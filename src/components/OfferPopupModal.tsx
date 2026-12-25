import React, { useEffect } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { OfferPopupLinkPage } from '../types';

interface OfferPopupModalProps {
  isOpen: boolean;
  imageSrc: string;
  title?: string;
  linkPage?: OfferPopupLinkPage;
  onClose: () => void;
  onAction: (page: Exclude<OfferPopupLinkPage, 'none'>) => void;
}

const ACTION_LABELS: Record<Exclude<OfferPopupLinkPage, 'none'>, string> = {
  daily: 'Shop Offers Now',
  functions: 'View Function & Bulk Packs',
  budget: 'Open Budget List',
  quote: 'Request Event Quote',
};

export const OfferPopupModal: React.FC<OfferPopupModalProps> = ({
  isOpen,
  imageSrc,
  title,
  linkPage = 'daily',
  onClose,
  onAction,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !imageSrc) return null;

  const hasAction = linkPage && linkPage !== 'none';
  const safeImageSrc = /^(data:image\/(jpeg|jpg|png|webp);base64,|https:\/\/|\/)/i.test(imageSrc)
    ? imageSrc
    : '';
  if (!safeImageSrc) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Special Store Offer'}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl overflow-hidden bg-white shadow-2xl border border-stone-200 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close offer popup"
          className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-white text-stone-900 border border-stone-300 shadow-lg flex items-center justify-center hover:bg-stone-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {hasAction ? (
          <button
            type="button"
            onClick={() => {
              onClose();
              onAction(linkPage);
            }}
            className="block w-full bg-[#FAF9F5] cursor-pointer focus:outline-none"
          >
            <img
              src={safeImageSrc}
              alt={title || 'Aziz&co. Special Offer'}
              className="w-full max-h-[68vh] object-contain mx-auto"
            />
          </button>
        ) : (
          <div className="w-full bg-[#FAF9F5]">
            <img
              src={safeImageSrc}
              alt={title || 'Aziz&co. Special Offer'}
              className="w-full max-h-[72vh] object-contain mx-auto"
            />
          </div>
        )}

        {(title?.trim() || hasAction) && (
          <div className="px-4 py-3.5 bg-white border-t border-stone-200 flex items-center justify-between gap-3">
            {title?.trim() ? (
              <p className="text-xs sm:text-sm font-bold text-stone-900 leading-snug line-clamp-2">
                {title.trim()}
              </p>
            ) : (
              <span className="text-xs font-medium text-stone-600">
                Aziz&amp;co. · Alinagar, Hyderabad
              </span>
            )}
            {hasAction && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAction(linkPage);
                }}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold cursor-pointer transition-colors"
              >
                <span>{ACTION_LABELS[linkPage]}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
