import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, X } from 'lucide-react';

interface QrShareModalProps {
  onClose: () => void;
}

export function QrShareModal({ onClose }: QrShareModalProps) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-blue-500/30 bg-white p-6 shadow-2xl dark:border-sky-400/25 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              QR ile Katıl
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Telefon kamerasıyla okutup hemen dene
            </p>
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

        {/* Crisp High-Contrast QR Code */}
        <div className="mt-5 flex items-center justify-center rounded-2xl bg-white p-5 shadow-inner ring-1 ring-slate-200">
          <QRCodeSVG
            value={url}
            size={210}
            level="M"
            fgColor="#0f172a"
            bgColor="#ffffff"
          />
        </div>

        {/* URL & Copy Button */}
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-950">
          <span className="flex-1 truncate px-1.5 font-mono text-[11px] text-slate-600 dark:text-sky-200">
            {url}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 active:scale-95"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Kopyalandı
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Kopyala
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
