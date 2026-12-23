import { ArrowRight, CheckCircle2, RotateCcw, X } from 'lucide-react';
import { MissionId } from '../types/robot';

interface MissionCompleteModalProps {
  missionId: MissionId;
  missionTitle: string;
  blockCount: number;
  elapsedSeconds: number;
  onNextMission: () => void;
  onRetry: () => void;
  onClose: () => void;
}

export function MissionCompleteModal({
  missionId,
  missionTitle,
  blockCount,
  elapsedSeconds,
  onNextMission,
  onRetry,
  onClose,
}: MissionCompleteModalProps) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-blue-500/30 bg-white p-6 shadow-2xl dark:border-sky-400/25 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/15 text-blue-600 dark:bg-sky-400/15 dark:text-sky-300">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          Görev Tamamlandı
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {missionTitle} başarıyla çözüldü.
        </p>

        {/* Clean Metrics */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
              Blok Sayısı
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-blue-700 dark:text-sky-300">
              {blockCount}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
              Süre
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-blue-700 dark:text-sky-300">
              {elapsedSeconds.toFixed(1)}s
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex items-center gap-2">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Tekrar Dene
          </button>

          {missionId === 'mission-1' && (
            <button
              type="button"
              onClick={onNextMission}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-bold text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-700 active:scale-95"
            >
              Görev 2&apos;ye Geç
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
