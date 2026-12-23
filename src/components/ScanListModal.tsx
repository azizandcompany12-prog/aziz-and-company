import React, { useState, useRef, useMemo } from 'react';
import {
  Camera,
  ImagePlus,
  X,
  Trash2,
  Plus,
  Check,
  Loader2,
  AlertTriangle,
  ShoppingCart,
  FileText,
  RotateCcw,
  Eye,
  EyeOff,
  Send
} from 'lucide-react';
import { Product, ScannedListItem } from '../types';
import { findBestProductMatch, formatScannedListText } from '../utils/matchProduct';
import { scanListInBrowser } from '../utils/ocrList';

interface ScanListModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onAddMatchedToCart: (entries: { product: Product; quantity: number }[]) => void;
  onSendToQuote: (formattedText: string, photoDataUrl?: string) => void;
}

const UNIT_OPTIONS = ['kg', 'g', 'L', 'ml', 'bag', 'tin', 'box', 'pack', 'jar', 'pcs'];

async function compressImageFile(
  file: File,
  maxDimension: number,
  quality: number
): Promise<{ dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not load this image. Please try a JPG or PNG photo.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image processing is unavailable in this browser.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({ dataUrl });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const ScanListModal: React.FC<ScanListModalProps> = ({
  isOpen,
  onClose,
  products,
  onAddMatchedToCart,
  onSendToQuote
}) => {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const directPhotoInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<'upload' | 'scanning' | 'review'>('upload');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [items, setItems] = useState<ScannedListItem[]>([]);
  const [summary, setSummary] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [showRawText, setShowRawText] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPhotoOnMobile, setShowPhotoOnMobile] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<string>('Starting free text reader...');
  const [ocrProgress, setOcrProgress] = useState<number>(0);

  const matchedMap = useMemo(() => {
    const map: Record<string, Product | null> = {};
    for (const item of items) {
      map[item.id] = findBestProductMatch(item.name, item.unit, item.quantity, products);
    }
    return map;
  }, [items, products]);

  const checkedCount = items.filter((i) => i.checked && i.name.trim()).length;
  const matchedChecked = items.filter((i) => i.checked && i.name.trim() && matchedMap[i.id]);
  const uncertainCount = items.filter((i) => i.uncertain).length;

  if (!isOpen) return null;

  const resetAll = () => {
    setStep('upload');
    setPreviewUrl(null);
    setThumbnailUrl(null);
    setItems([]);
    setSummary('');
    setRawText('');
    setShowRawText(false);
    setErrorMsg(null);
    setShowPhotoOnMobile(false);
    setOcrStatus('Starting free text reader...');
    setOcrProgress(0);
  };

  const handleClose = () => {
    onClose();
  };

  const runBrowserOcr = async (dataUrl: string) => {
    setStep('scanning');
    setErrorMsg(null);
    setOcrProgress(4);
    setOcrStatus('Starting free text reader...');

    try {
      const result = await scanListInBrowser(dataUrl, (info) => {
        setOcrStatus(info.status);
        setOcrProgress(info.progress);
      });

      setItems(result.items);
      setSummary(result.summary);
      setRawText(result.rawText);
      setStep('review');
    } catch {
      setErrorMsg(
        'Could not read text on this photo. You can retry or send the photo directly to your quote for our team to read.'
      );
      setStep('upload');
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please choose a photo file (JPG, PNG, or WebP).');
      return;
    }

    setErrorMsg(null);
    try {
      const full = await compressImageFile(file, 1600, 0.85);
      const thumb = await compressImageFile(file, 720, 0.65);
      setPreviewUrl(full.dataUrl);
      setThumbnailUrl(thumb.dataUrl);
      await runBrowserOcr(full.dataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to process photo.');
      setStep('upload');
    }
  };

  const handleDirectPhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please choose a photo file (JPG, PNG, or WebP).');
      return;
    }

    try {
      const thumb = await compressImageFile(file, 720, 0.65);
      onSendToQuote(
        '• Order list attached as photo slip (please read the attached image and share rates)',
        thumb.dataUrl
      );
      resetAll();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to attach photo.');
    }
  };

  const handleSendCurrentPhotoDirectly = () => {
    if (!thumbnailUrl) return;
    onSendToQuote(
      '• Order list attached as photo slip (please read the attached image and share rates)',
      thumbnailUrl
    );
    resetAll();
    onClose();
  };

  const updateItem = (id: string, patch: Partial<ScannedListItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const addBlankItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}`,
        name: '',
        quantity: 1,
        unit: 'kg',
        notes: '',
        uncertain: false,
        checked: true,
      },
    ]);
  };

  const handleAddMatched = () => {
    const aggregated = new Map<string, { product: Product; quantity: number }>();
    for (const item of matchedChecked) {
      const matched = matchedMap[item.id];
      if (!matched) continue;
      const count =
        item.unit === 'g' || item.unit === 'ml'
          ? 1
          : Math.max(1, Math.round(item.quantity));
      const existing = aggregated.get(matched.id);
      if (existing) {
        existing.quantity += count;
      } else {
        aggregated.set(matched.id, { product: matched, quantity: count });
      }
    }
    const entries = Array.from(aggregated.values());
    if (entries.length === 0) return;
    onAddMatchedToCart(entries);
    resetAll();
    onClose();
  };

  const handleSendListToQuote = () => {
    const formatted = formatScannedListText(items);
    if (!formatted) return;
    onSendToQuote(formatted, thumbnailUrl || undefined);
    resetAll();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/70 backdrop-blur-xs p-0 sm:p-4">
      <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

      <div className="relative bg-white w-full sm:max-w-4xl rounded-t-3xl sm:rounded-2xl shadow-2xl border border-stone-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mt-3 sm:hidden" />

        {/* Header */}
        <div className="px-5 py-4 bg-[#05231A] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EBC986]/20 border border-[#EBC986]/40 flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5 text-[#EBC986]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#F5E1B5] leading-tight truncate">
                Scan Written Grocery List
              </h2>
              <p className="text-[11px] text-emerald-100/80 truncate">
                Free on-device reading — no extra cost, review before ordering
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Close list scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hidden file inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileSelected}
          className="hidden"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelected}
          className="hidden"
        />
        <input
          ref={directPhotoInputRef}
          type="file"
          accept="image/*"
          onChange={handleDirectPhotoSelected}
          className="hidden"
        />

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {/* STEP 1: UPLOAD / CAPTURE */}
          {step === 'upload' && (
            <div className="max-w-xl mx-auto py-3 sm:py-5 space-y-5">
              {errorMsg && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  <div className="space-y-2 flex-1">
                    <p className="font-medium">{errorMsg}</p>
                    <div className="flex flex-wrap items-center gap-3">
                      {previewUrl && (
                        <button
                          type="button"
                          onClick={() => runBrowserOcr(previewUrl)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-red-900 underline cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Retry same photo</span>
                        </button>
                      )}
                      {thumbnailUrl && (
                        <button
                          type="button"
                          onClick={handleSendCurrentPhotoDirectly}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#06281E] underline cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send photo straight to quote</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="text-center space-y-2">
                <h3 className="font-serif text-2xl font-bold text-stone-900">
                  Skip the Typing — 100% Free
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Take a photo of your grocery slip or bill. Text reading runs right on your phone for free — or send the photo straight to our team with zero waiting.
                </p>
              </div>

              {/* Primary Capture & Gallery Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="p-5 rounded-2xl bg-[#06281E] hover:bg-[#0b3e2f] text-white flex flex-col items-center justify-center gap-2.5 shadow-md transition-all active:scale-[0.98] cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-full bg-[#EBC986]/20 flex items-center justify-center">
                    <Camera className="w-6 h-6 text-[#EBC986]" />
                  </div>
                  <div className="text-center">
                    <div className="text-sm font-bold">Take Photo &amp; Read</div>
                    <div className="text-[11px] text-emerald-100/75 mt-0.5">
                      Free on-device scanner
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="p-5 rounded-2xl bg-[#FBF2E4] hover:bg-[#f4e6cf] text-stone-900 border border-[#E6D0AF] flex flex-col items-center justify-center gap-2.5 shadow-xs transition-all active:scale-[0.98] cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-full bg-[#9A6533]/12 flex items-center justify-center">
                    <ImagePlus className="w-6 h-6 text-[#8B5A2B]" />
                  </div>
                  <div className="text-center">
                    <div className="text-sm font-bold">Upload &amp; Read</div>
                    <div className="text-[11px] text-stone-600 mt-0.5">
                      Saved bill or list screenshot
                    </div>
                  </div>
                </button>
              </div>

              {/* Zero-effort Direct Photo Slip option */}
              <div className="p-4 rounded-2xl bg-[#EBF3EE] border border-emerald-900/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs sm:text-sm font-bold text-[#06281E]">
                    Messy handwriting or Hindi / Urdu / Telugu slip?
                  </p>
                  <p className="text-[11px] text-stone-600">
                    Skip text scanning and send your photo directly — AZ &amp; Co. staff will read it and prepare your quote.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => directPhotoInputRef.current?.click()}
                  className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-stone-50 text-[#06281E] border border-[#06281E]/25 font-bold text-xs shadow-2xs transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Photo Directly</span>
                </button>
              </div>

              {/* Practical tips */}
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-600 space-y-1.5">
                <p className="font-semibold text-stone-900">Honest note about free scanning:</p>
                <p>· Works best on clear printed bills, typed screenshots, and neat English block writing.</p>
                <p>· First scan takes a few extra seconds to load the reader into your browser; after that it is faster.</p>
                <p>· Nothing leaves your device during scanning — zero cost, forever.</p>
              </div>
            </div>
          )}

          {/* STEP 2: SCANNING */}
          {step === 'scanning' && (
            <div className="max-w-md mx-auto py-8 text-center space-y-5">
              {previewUrl && (
                <div className="relative mx-auto w-56 h-72 rounded-2xl overflow-hidden border border-stone-200 shadow-md bg-stone-100">
                  <img
                    src={previewUrl}
                    alt="Uploaded grocery list being read"
                    className="w-full h-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 bg-[#05231A]/45 flex flex-col items-center justify-center gap-2.5 text-white px-4">
                    <Loader2 className="w-9 h-9 text-[#EBC986] animate-spin" />
                    <span className="text-xs font-bold">{ocrProgress}%</span>
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <h3 className="font-serif text-xl font-bold text-stone-900">
                  Reading Your List on This Device
                </h3>
                <p className="text-xs text-stone-600">{ocrStatus}</p>

                <progress
                  value={ocrProgress}
                  max={100}
                  aria-label="List reading progress"
                  className="w-full h-2 rounded-full overflow-hidden accent-[#06281E] [&::-webkit-progress-bar]:bg-stone-200 [&::-webkit-progress-value]:bg-[#06281E] [&::-moz-progress-bar]:bg-[#06281E]"
                />

                {thumbnailUrl && (
                  <button
                    type="button"
                    onClick={handleSendCurrentPhotoDirectly}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#06281E] underline cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Skip waiting &amp; send photo directly to quote</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: REVIEW & EDIT */}
          {step === 'review' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Original Slip Photo */}
              <div className="lg:col-span-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Original Slip
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPhotoOnMobile((prev) => !prev)}
                      className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-[#06281E] cursor-pointer"
                    >
                      {showPhotoOnMobile ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showPhotoOnMobile ? 'Hide' : 'View Photo'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetAll}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-stone-900 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Rescan</span>
                    </button>
                  </div>
                </div>

                {previewUrl && (
                  <div
                    className={`${
                      showPhotoOnMobile ? 'block' : 'hidden'
                    } lg:block rounded-xl overflow-hidden border border-stone-200 bg-stone-100 shadow-xs`}
                  >
                    <img
                      src={previewUrl}
                      alt="Original grocery list"
                      className="w-full max-h-96 object-contain bg-stone-900/5"
                    />
                  </div>
                )}

                <div className="p-3 rounded-xl bg-[#EBF3EE] border border-emerald-900/10 text-xs text-stone-700 space-y-1.5">
                  <p className="font-semibold text-[#06281E]">{summary}</p>
                  {uncertainCount > 0 && (
                    <p className="text-amber-800 flex items-center gap-1 font-medium">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{uncertainCount} item{uncertainCount > 1 ? 's' : ''} marked to double-check</span>
                    </p>
                  )}
                  {rawText.trim() && (
                    <button
                      type="button"
                      onClick={() => setShowRawText((prev) => !prev)}
                      className="text-[11px] font-semibold text-[#06281E] underline cursor-pointer"
                    >
                      {showRawText ? 'Hide raw read text' : 'Show raw read text'}
                    </button>
                  )}
                </div>

                {showRawText && rawText.trim() && (
                  <pre className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-[11px] text-stone-700 whitespace-pre-wrap max-h-40 overflow-y-auto font-mono">
                    {rawText}
                  </pre>
                )}

                {thumbnailUrl && (
                  <button
                    type="button"
                    onClick={handleSendCurrentPhotoDirectly}
                    className="w-full py-2.5 px-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-[#06281E]" />
                    <span>Skip edits &amp; send photo only</span>
                  </button>
                )}
              </div>

              {/* Right: Editable List */}
              <div className="lg:col-span-8 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Review &amp; Edit Items ({checkedCount} selected)
                  </span>
                  <button
                    type="button"
                    onClick={addBlankItem}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#06281E] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add missing item</span>
                  </button>
                </div>

                {items.length === 0 ? (
                  <div className="p-8 rounded-xl border border-dashed border-stone-300 text-center space-y-3 bg-stone-50">
                    <p className="text-sm text-stone-600">
                      The free reader couldn't pick out clear printed lines on this photo. You can send the photo straight to your quote and our team will read it for you, or add items manually.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {thumbnailUrl && (
                        <button
                          type="button"
                          onClick={handleSendCurrentPhotoDirectly}
                          className="px-4 py-2 rounded-lg bg-[#06281E] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5 text-[#EBC986]" />
                          <span>Send Photo Directly to Quote</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={resetAll}
                        className="px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-800 text-xs font-semibold cursor-pointer"
                      >
                        Try Another Photo
                      </button>
                      <button
                        type="button"
                        onClick={addBlankItem}
                        className="px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-800 text-xs font-semibold cursor-pointer"
                      >
                        Add Item Manually
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {items.map((item) => {
                      const matched = matchedMap[item.id];
                      return (
                        <div
                          key={item.id}
                          className={`p-3 rounded-xl border transition-colors ${
                            item.uncertain
                              ? 'bg-amber-50/70 border-amber-300'
                              : item.checked
                              ? 'bg-white border-stone-200'
                              : 'bg-stone-50 border-stone-200 opacity-60'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() => updateItem(item.id, { checked: !item.checked })}
                              aria-label={item.checked ? 'Uncheck item' : 'Check item'}
                              className={`mt-2 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                item.checked
                                  ? 'bg-[#06281E] border-[#06281E] text-[#EBC986]'
                                  : 'bg-white border-stone-300'
                              }`}
                            >
                              {item.checked && <Check className="w-3.5 h-3.5" />}
                            </button>

                            <div className="flex-1 min-w-0 space-y-2">
                              <div className="grid grid-cols-12 gap-2">
                                <input
                                  type="text"
                                  value={item.name}
                                  placeholder="Item name"
                                  onChange={(e) =>
                                    updateItem(item.id, { name: e.target.value, uncertain: false })
                                  }
                                  className="col-span-12 sm:col-span-7 px-3 py-2 text-xs sm:text-sm font-semibold bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E] focus:bg-white text-stone-900"
                                />
                                <input
                                  type="number"
                                  min="0.1"
                                  step="any"
                                  value={item.quantity}
                                  onChange={(e) =>
                                    updateItem(item.id, {
                                      quantity: Math.max(0.1, Number(e.target.value) || 1),
                                      uncertain: false,
                                    })
                                  }
                                  className="col-span-5 sm:col-span-2 px-2.5 py-2 text-xs sm:text-sm font-mono font-bold text-center bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E] focus:bg-white text-stone-900"
                                />
                                <select
                                  value={item.unit}
                                  onChange={(e) =>
                                    updateItem(item.id, { unit: e.target.value, uncertain: false })
                                  }
                                  className="col-span-7 sm:col-span-3 px-2 py-2 text-xs sm:text-sm font-medium bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E] focus:bg-white text-stone-900"
                                >
                                  {UNIT_OPTIONS.map((u) => (
                                    <option key={u} value={u}>
                                      {u}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                <div className="flex flex-wrap items-center gap-2 text-stone-500">
                                  {item.uncertain && (
                                    <span className="font-semibold text-amber-800">
                                      Please verify reading
                                    </span>
                                  )}
                                  {item.notes && (
                                    <span className="text-stone-500">{item.notes}</span>
                                  )}
                                  {matched && (
                                    <span className="text-[#06281E] font-medium">
                                      Store match: {matched.shortName || matched.name} ({matched.packageSize}) ·{' '}
                                      <span className="font-mono font-bold">
                                        ₹{matched.price.toLocaleString('en-IN')}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="mt-1.5 p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar (Review Step) */}
        {step === 'review' && items.length > 0 && (
          <div className="px-5 py-4 border-t border-stone-200 bg-[#FAF9F5] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleSendListToQuote}
              disabled={checkedCount === 0}
              className="flex-1 py-3 px-4 rounded-xl bg-[#FBF2E4] hover:bg-[#f2e2c8] disabled:opacity-50 text-[#05231A] border border-[#E0C7A0] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#9A6533]" />
              <span>Send List + Photo to Quote Form</span>
            </button>

            <button
              type="button"
              onClick={handleAddMatched}
              disabled={matchedChecked.length === 0}
              className="flex-1 py-3 px-4 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4 text-[#EBC986]" />
              <span>
                Add {matchedChecked.length} Matched Item{matchedChecked.length === 1 ? '' : 's'} to Cart
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
