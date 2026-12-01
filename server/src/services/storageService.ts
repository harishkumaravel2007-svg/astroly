import fs from 'node:fs';
import path from 'node:path';

const STORAGE_DIR = path.resolve(process.cwd(), process.env.LOCAL_STORAGE_DIR || 'storage');
const PDF_DIR = path.join(STORAGE_DIR, 'pdfs');
const BACKUP_DIR = path.join(STORAGE_DIR, 'backups');

export function ensureStorageDirs() {
  fs.mkdirSync(PDF_DIR, { recursive: true });
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

export function savePdfFile(fileName: string, buffer: Buffer): { storagePath: string; fileSizeBytes: number } {
  ensureStorageDirs();
  const fullPath = path.join(PDF_DIR, fileName);
  fs.writeFileSync(fullPath, buffer);
  return {
    storagePath: `/storage/pdfs/${fileName}`,
    fileSizeBytes: buffer.length,
  };
}

export function getPdfAbsolutePath(fileName: string): string {
  return path.join(PDF_DIR, path.basename(fileName));
}

export function getStorageDirs() {
  ensureStorageDirs();
  return { STORAGE_DIR, PDF_DIR, BACKUP_DIR };
}
