import React, { useEffect, useState } from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Download,
  FileText,
  Image as ImageIcon,
  Maximize2
} from 'lucide-react';

interface BillPhotoLightboxProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  title?: string;
  subtitle?: string;
  digitalBillText?: string;
  downloadName?: string;
}

const ROTATE_CLASSES = ['rotate-0', 'rotate-90', 'rotate-180', '-rotate-90'] as const;

export const BillPhotoLightbox: React.FC<BillPhotoLightboxProps> = ({
  isOpen,
  onClose,
  imageUrl,
  title = 'Uploaded Bill Photo',
  subtitle,
  digitalBillText,
  downloadName = 'bill-photo.jpg'
}) => {
  const [zoomLevel, setZoomLevel] = useState<1 | 2 | 3>(1);
  const [rotationIdx, setRotationIdx] = useState<0 | 1 | 2 | 3>(0);
  const [showTextPanel, setShowTextPanel] = useState<boolean>(Boolean(digitalBillText?.trim()));

  useEffect(() => {
    if (!isOpen) return;
    setZoomLevel(1);
    setRotationIdx(0);
    setShowTextPanel(Boolean(digitalBillText?.trim()));
  }, [isOpen, imageUrl, digitalBillText]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !imageUrl) return null;

  const hasText = Boolean(digitalBillText && digitalBillText.trim());
  const zoomClass =
    zoomLevel === 1
      ? 'max-h-[72vh] max-w-full w-auto object-contain'
      : zoomLevel === 2
      ? 'w-[150%] max-w-none h-auto object-contain'
      : 'w-[220%] max-w-none h-auto object-contain';

  const handleZoomIn = () => setZoomLevel((prev) => (prev === 1 ? 2 : 3));
  const handleZoomOut = () => setZoomLevel((prev) => (prev === 3 ? 2 : 1));
  const handleRotate = () => setRotationIdx((prev) => ((prev + 1) % 4) as 0 | 1 | 2 | 3);

  return (
    <div
      className="fixed inset-0 z-[70] bg-stone-950/90 flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-6xl max-h-[94vh] bg-stone-900 text-white rounded-2xl border border-stone-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Toolbar */}
        <div className="px-4 py-3 bg-[#05231A] border-b border-emerald-900/70 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EBC986]/20 border border-[#EBC986]/40 flex items-center justify-center shrink-0">
              <ImageIcon className="w-4 h-4 text-[#EBC986]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#F5E1B5] truncate">{title}</h3>
              {subtitle && (
                <p className="text-[11px] text-emerald-100/80 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoomLevel === 1}
              aria-label="Zoom out"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white cursor-pointer transition-colors"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel(1)}
              className="px-2 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-mono font-bold text-[#F5E1B5] cursor-pointer transition-colors"
              title="Reset zoom"
            >
              {zoomLevel === 1 ? 'Fit' : zoomLevel === 2 ? '150%' : '220%'}
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoomLevel === 3}
              aria-label="Zoom in"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white cursor-pointer transition-colors"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRotate}
              aria-label="Rotate image 90 degrees"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
              title="Rotate 90°"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            {hasText && (
              <button
                type="button"
                onClick={() => setShowTextPanel((prev) => !prev)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  showTextPanel
                    ? 'bg-[#EBC986] text-[#05231A]'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{showTextPanel ? 'Hide Digital Bill' : 'Show Digital Bill'}</span>
              </button>
            )}

            {(/^(data:image\/|https?:\/\/|\/)/i.test(imageUrl)) && (
              <a
                href={imageUrl}
                download={downloadName}
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
                title="Download original bill photo"
                aria-label="Download original bill photo"
              >
                <Download className="w-4 h-4" />
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close photo viewer"
              className="p-2 rounded-lg bg-white/15 hover:bg-red-600 text-white cursor-pointer transition-colors ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer Area */}
        <div
          className={`flex-1 min-h-0 grid grid-cols-1 ${
            hasText && showTextPanel ? 'lg:grid-cols-12' : ''
          }`}
        >
          {/* Real Uploaded Bill Photo */}
          <div
            className={`${
              hasText && showTextPanel ? 'lg:col-span-7 border-b lg:border-b-0 lg:border-r border-stone-700' : ''
            } overflow-auto bg-stone-950 flex items-center justify-center p-3 sm:p-5 min-h-[45vh]`}
          >
            <img
              src={imageUrl}
              alt={title}
              className={`${zoomClass} ${ROTATE_CLASSES[rotationIdx]} rounded-lg bg-white shadow-xl transition-transform duration-150`}
            />
          </div>

          {/* Converted Digital / Written Bill Side-by-Side Panel */}
          {hasText && showTextPanel && (
            <div className="lg:col-span-5 bg-[#FAF9F5] text-stone-900 flex flex-col max-h-[38vh] lg:max-h-full overflow-hidden">
              <div className="px-4 py-2.5 bg-white border-b border-stone-200 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#06281E]">
                  <FileText className="w-4 h-4 text-emerald-800" />
                  <span>Digital Typed Bill / List</span>
                </div>
                <span className="text-[10px] text-stone-500 font-medium">
                  Side-by-side verification
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <pre className="whitespace-pre-wrap font-mono text-xs sm:text-[13px] leading-relaxed text-stone-800 bg-white border border-stone-200 rounded-xl p-3.5 shadow-2xs">
                  {digitalBillText}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Hint Bar */}
        <div className="px-4 py-2 bg-stone-900 border-t border-stone-800 text-[11px] text-stone-400 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <Maximize2 className="w-3 h-3 text-[#EBC986]" />
            <span>Use Zoom or Rotate if the slip was photographed sideways or with small writing.</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-[#EBC986] hover:underline cursor-pointer"
          >
            Close (Esc)
          </button>
        </div>
      </div>
    </div>
  );
};
