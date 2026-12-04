import crypto from 'node:crypto';
import path from 'node:path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_BUCKETS = [
  'astro-pdf-reports',
  'customer-documents',
  'profile-images',
  'encrypted-backups',
] as const;

export type SupabaseBucket = (typeof SUPABASE_BUCKETS)[number];

interface BucketPolicy {
  allowedMimeTypes: string[];
  allowedExtensions: string[];
  maxSizeBytes: number;
}

export const BUCKET_POLICIES: Record<SupabaseBucket, BucketPolicy> = {
  'astro-pdf-reports': {
    allowedMimeTypes: ['application/pdf'],
    allowedExtensions: ['.pdf'],
    maxSizeBytes: 15 * 1024 * 1024,
  },
  'customer-documents': {
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain'],
    allowedExtensions: ['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.txt'],
    maxSizeBytes: 10 * 1024 * 1024,
  },
  'profile-images': {
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
    maxSizeBytes: 5 * 1024 * 1024,
  },
  'encrypted-backups': {
    allowedMimeTypes: ['application/json', 'application/octet-stream'],
    allowedExtensions: ['.enc.json', '.json', '.dump'],
    maxSizeBytes: 50 * 1024 * 1024,
  },
};

export class SupabaseStorageError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = 'SUPABASE_STORAGE_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function isSupabaseStorageConfigured(): { configured: boolean; urlSet: boolean; serviceRoleKeySet: boolean } {
  const urlSet = Boolean(process.env.SUPABASE_URL?.trim());
  const serviceRoleKeySet = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  return { configured: urlSet && serviceRoleKeySet, urlSet, serviceRoleKeySet };
}

export function getSupabaseAdminClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new SupabaseStorageError(
      'Supabase Storage credentials are not configured on the backend (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing).',
      503,
      'SUPABASE_NOT_CONFIGURED'
    );
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function validateUploadInput(params: {
  bucket: SupabaseBucket;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  customerId?: string;
}): { objectPath: string; sanitizedName: string } {
  const policy = BUCKET_POLICIES[params.bucket];
  if (!policy) {
    throw new SupabaseStorageError(`Unsupported bucket: ${params.bucket}`, 400, 'INVALID_BUCKET');
  }

  const baseName = path.basename(params.fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
  const lower = baseName.toLowerCase();
  const hasValidExt = policy.allowedExtensions.some((ext) => lower.endsWith(ext));
  if (!hasValidExt) {
    throw new SupabaseStorageError(
      `File extension not allowed for bucket ${params.bucket}. Allowed: ${policy.allowedExtensions.join(', ')}`,
      400,
      'INVALID_EXTENSION'
    );
  }

  if (!policy.allowedMimeTypes.includes(params.mimeType)) {
    throw new SupabaseStorageError(
      `MIME type ${params.mimeType} not allowed for bucket ${params.bucket}.`,
      400,
      'INVALID_MIME_TYPE'
    );
  }

  if (params.buffer.length === 0 || params.buffer.length > policy.maxSizeBytes) {
    throw new SupabaseStorageError(
      `File size (${params.buffer.length} bytes) exceeds limit (${policy.maxSizeBytes} bytes) for ${params.bucket}.`,
      413,
      'FILE_TOO_LARGE'
    );
  }

  if (params.bucket !== 'encrypted-backups' && !params.customerId) {
    throw new SupabaseStorageError('customerId is required for customer-scoped storage buckets.', 400, 'MISSING_CUSTOMER_ID');
  }

  const uniquePrefix = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
  const objectPath =
    params.bucket === 'encrypted-backups'
      ? `backups/${uniquePrefix}_${baseName}`
      : `customers/${params.customerId}/${uniquePrefix}_${baseName}`;

  return { objectPath, sanitizedName: baseName };
}

export function assertCustomerObjectScope(bucket: SupabaseBucket, objectPath: string, customerId?: string) {
  if (objectPath.includes('..') || objectPath.startsWith('/')) {
    throw new SupabaseStorageError('Invalid storage object path.', 400, 'INVALID_OBJECT_PATH');
  }
  if (bucket === 'encrypted-backups') {
    if (!objectPath.startsWith('backups/')) {
      throw new SupabaseStorageError('Invalid backup object path.', 403, 'FORBIDDEN_OBJECT_PATH');
    }
    return;
  }
  if (!customerId || !objectPath.startsWith(`customers/${customerId}/`)) {
    throw new SupabaseStorageError('Cross-customer file access denied.', 403, 'CROSS_CUSTOMER_ACCESS_DENIED');
  }
}

export async function ensurePrivateBuckets() {
  const supabase = getSupabaseAdminClient();
  const { data: existing, error: listErr } = await supabase.storage.listBuckets();
  if (listErr) throw new SupabaseStorageError(listErr.message, 502, 'BUCKET_LIST_FAILED');

  const existingNames = new Set((existing || []).map((b) => b.name));
  const results: Array<{ bucket: string; status: 'EXISTS' | 'CREATED' }> = [];

  for (const bucket of SUPABASE_BUCKETS) {
    if (existingNames.has(bucket)) {
      results.push({ bucket, status: 'EXISTS' });
    } else {
      const policy = BUCKET_POLICIES[bucket];
      const { error: createErr } = await supabase.storage.createBucket(bucket, {
        public: false,
        fileSizeLimit: policy.maxSizeBytes,
        allowedMimeTypes: policy.allowedMimeTypes,
      });
      if (createErr) throw new SupabaseStorageError(createErr.message, 502, 'BUCKET_CREATE_FAILED');
      results.push({ bucket, status: 'CREATED' });
    }
  }
  return results;
}

export async function uploadPrivateObject(params: {
  bucket: SupabaseBucket;
  customerId?: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}) {
  const { objectPath } = validateUploadInput(params);
  const supabase = getSupabaseAdminClient();
  const { error } = await supabase.storage.from(params.bucket).upload(objectPath, params.buffer, {
    contentType: params.mimeType,
    upsert: false,
  });
  if (error) throw new SupabaseStorageError(error.message, 502, 'UPLOAD_FAILED');
  return { bucket: params.bucket, objectPath, sizeBytes: params.buffer.length, mimeType: params.mimeType };
}

export async function createPrivateSignedUrl(bucket: SupabaseBucket, objectPath: string, expiresInSeconds = 60) {
  const ttl = Math.max(15, Math.min(300, expiresInSeconds));
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(objectPath, ttl);
  if (error || !data?.signedUrl) {
    throw new SupabaseStorageError(error?.message || 'Failed to generate signed URL', 502, 'SIGNED_URL_FAILED');
  }
  return { signedUrl: data.signedUrl, expiresInSeconds: ttl };
}

export async function downloadPrivateObject(bucket: SupabaseBucket, objectPath: string): Promise<Buffer> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase.storage.from(bucket).download(objectPath);
  if (error || !data) {
    throw new SupabaseStorageError(error?.message || 'Object not found in Supabase Storage', 404, 'DOWNLOAD_FAILED');
  }
  return Buffer.from(await data.arrayBuffer());
}

export async function deletePrivateObject(bucket: SupabaseBucket, objectPath: string) {
  const supabase = getSupabaseAdminClient();
  const { error } = await supabase.storage.from(bucket).remove([objectPath]);
  if (error) throw new SupabaseStorageError(error.message, 502, 'DELETE_FAILED');
  return { deleted: true, bucket, objectPath };
}

export async function listPrivateObjectsMetadata(bucket: SupabaseBucket, prefix: string) {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase.storage.from(bucket).list(prefix, { limit: 100 });
  if (error) throw new SupabaseStorageError(error.message, 502, 'LIST_FAILED');
  return (data || []).map((item) => ({
    name: item.name,
    id: item.id,
    updatedAt: item.updated_at,
    createdAt: item.created_at,
    metadata: item.metadata,
  }));
}
