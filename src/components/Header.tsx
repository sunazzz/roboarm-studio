import { useEffect, useState } from 'react';
import {
  Cpu,
  Maximize2,
  Minimize2,
  Moon,
  QrCode,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { MissionId } from '../types/robot';

interface HeaderProps {
  activeMission: MissionId;
  onSelectMission: (id: MissionId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onCalibrate: () => void;
  onOpenQr: () => void;
}

export function Header({
  activeMission,
  onSelectMission,
  isDark,
  onToggleTheme,
  onCalibrate,
  onOpenQr,
}: HeaderProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-600 to-blue-900 text-white shadow-md shadow-blue-600/25">
            <Cpu className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <h1 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-white">
              Roboarm Studio
            </h1>
            <p className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">
              3D Robot Kol &amp; Blok Kodlama
            </p>
          </div>
        </div>

        {/* Mission Selector */}
        <div
          className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
          role="tablist"
          aria-label="Görev Seçimi"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeMission === 'mission-1'}
            onClick={() => onSelectMission('mission-1')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all sm:text-sm ${
              activeMission === 'mission-1'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Görev 1
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeMission === 'mission-2'}
            onClick={() => onSelectMission('mission-2')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all sm:text-sm ${
              activeMission === 'mission-2'
                ? 'bg-blue-900 text-sky-100 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Görev 2
          </button>
        </div>

        {/* Utility Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onCalibrate}
            title="Sıfır Noktasına Dön"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5 text-sky-500" />
            <span className="hidden md:inline">Sıfırla</span>
          </button>

          <button
            type="button"
            onClick={onOpenQr}
            title="QR ile Katıl"
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600/30 bg-blue-600/10 px-2.5 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-600/20 active:scale-95 dark:border-sky-400/30 dark:bg-sky-400/10 dark:text-sky-300"
          >
            <QrCode className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">QR</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
            title={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran (Sunum Modu)'}
            className="hidden h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4 text-sky-400" />
            ) : (
              <Maximize2 className="h-4 w-4 text-sky-400" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Aydınlık moda geç' : 'Koyu moda geç'}
            title={isDark ? 'Aydınlık Mod (Projeksiyon)' : 'Koyu Mod'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="h-4 w-4 text-sky-300" /> : <Moon className="h-4 w-4 text-blue-700" />}
          </button>
        </div>
      </div>
    </header>
  );
}
