import React, { useEffect, useState } from 'react';
import { Compass, RefreshCw } from 'lucide-react';
import { apiRequest } from '../services/api';
import { JathagamData } from '../types/astro';

interface Props {
  activeChart: JathagamData | null;
  activeChartId: string | null;
}

export const PredictionsPage: React.FC<Props> = ({ activeChart, activeChartId }) => {
  const [predictions, setPredictions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const loadPredictions = async () => {
    if (!activeChart) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ predictions: any[] }>('/predictions/generate', {
        method: 'POST',
        body: JSON.stringify({ chart: activeChart, chartId: activeChartId ?? undefined }),
      });
      setPredictions(res.predictions);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeChart) loadPredictions();
  }, [activeChart?.input.name, activeChart?.calculationMethod]);

  if (!activeChart) {
    return (
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-8 text-center text-sm text-[#C9C0AE]">
        Please generate or select a customer Jathagam first to view 12-category Horoscope Predictions.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
        <div>
          <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">
            Horoscope Predictions Engine ({activeChart.input.name})
          </h1>
          <p className="text-xs text-[#C9C0AE]">
            Synthesizes D1, Vargas, Dasha/Bhukti, Gochara transits, Aspects & {activeChart.calculationMethod} tradition
          </p>
        </div>
        <button
          onClick={loadPredictions}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#070B16]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> {loading ? 'Analyzing...' : 'Refresh Predictions'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {predictions.map((p) => (
          <div key={p.category} className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222]/90 p-5 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-serif-luxury text-base font-semibold text-[#D4AF37]">
                <Compass className="h-4 w-4" /> {p.category}
              </div>
              <span className="rounded bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] font-semibold text-[#D4AF37]">
                Confidence: {p.confidence}
              </span>
            </div>
            <p className="mt-2 text-sm text-[#FBF8F1]">{p.prediction}</p>
            <div className="mt-2 text-[11px] text-[#D4AF37]">Applicable Period: {p.applicablePeriod}</div>

            <div className="mt-3 space-y-1 text-[#EAE2D0]">
              <div className="font-semibold text-[#C9C0AE]">Supporting Astrological Factors:</div>
              {p.supportingFactors.map((f: string, i: number) => (
                <div key={i}>• {f}</div>
              ))}
            </div>

            <div className="mt-3 rounded-lg border border-amber-500/20 bg-amber-950/20 p-2.5 text-[11px] text-amber-200">
              <strong>Conflicting / Qualifying Indications:</strong> {p.conflictingIndications.join(' ')}
            </div>

            <div className="mt-2 text-[10px] text-[#C9C0AE]/80">
              {p.calculationReferences.join(' | ')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
