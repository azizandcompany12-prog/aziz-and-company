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
  Send,
  Copy,
  Printer,
  ZoomIn,
  Mic,
  MicOff,
  Wand2
} from 'lucide-react';
import { Product, ScannedListItem } from '../types';
import { SHOP_INFO } from '../lib/deliveryZone';
import { useVoiceSearch } from '../lib/useVoiceSearch';
import { findBestProductMatch, formatScannedListText } from '../utils/matchProduct';
import { parseSpokenOrTypedList, scanListInBrowser } from '../utils/ocrList';
import { BillPhotoLightbox } from './BillPhotoLightbox';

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
  const [typedBillText, setTypedBillText] = useState<string>('');
  const [reviewMode, setReviewMode] = useState<'bill' | 'match'>('bill');
  const [copiedBill, setCopiedBill] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPhotoOnMobile, setShowPhotoOnMobile] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<string>('Reading your slip...');
  const [ocrProgress, setOcrProgress] = useState<number>(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [canTryOfflineFallback, setCanTryOfflineFallback] = useState(false);
  const [cleaningList, setCleaningList] = useState(false);

  const handleSmartCleanList = async () => {
    const clean = typedBillText.trim();
    if (!clean || cleaningList) return;
    setCleaningList(true);
    setErrorMsg(null);
    try {
      const response = await fetch('/api/clean-list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText: clean.slice(0, 1500) }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        rawText?: string;
        summary?: string;
        items?: ScannedListItem[];
        fallback?: boolean;
        error?: string;
      };
      if (response.ok && Array.isArray(data.items) && data.items.length > 0) {
        if (data.rawText) setTypedBillText(data.rawText);
        setItems(data.items);
        setSummary(data.summary || `Cleaned ${data.items.length} items — ready to add to cart.`);
        setReviewMode('match');
        return;
      }
      // Zero-cost fallback to free browser parser
      const offlineItems = parseSpokenOrTypedList(clean);
      if (offlineItems.length > 0) {
        setItems(offlineItems);
        setTypedBillText(offlineItems.map((it) => `${it.name} - ${it.quantity} ${it.unit}`).join('\n'));
        setSummary(data.error || `Matched ${offlineItems.length} items using offline cleanup.`);
        setReviewMode('match');
      } else {
        setErrorMsg(data.error || 'Could not separate items automatically — put one item per line.');
      }
    } catch {
      const offlineItems = parseSpokenOrTypedList(clean);
      if (offlineItems.length > 0) {
        setItems(offlineItems);
        setSummary(`Matched ${offlineItems.length} items using offline cleanup.`);
        setReviewMode('match');
      } else {
        setErrorMsg('Offline right now — put one item per line or tap Add to Cart.');
      }
    } finally {
      setCleaningList(false);
    }
  };

  const handleSpokenList = (spoken: string) => {
    const clean = spoken.trim();
    if (!clean) return;
    const parsedItems = parseSpokenOrTypedList(clean);
    const formattedLines =
      parsedItems.length > 0
        ? parsedItems.map((it) => `${it.name} - ${it.quantity} ${it.unit}`).join('\n')
        : clean;

    setTypedBillText((prev) => (prev.trim() ? `${prev.trim()}\n${formattedLines}` : formattedLines));
    if (parsedItems.length > 0) {
      setItems((prev) => [...prev, ...parsedItems]);
    }
    setSummary((prev) =>
      step === 'review' && prev
        ? 'Added your spoken items to the typed list below.'
        : `Heard ${parsedItems.length || 1} line${parsedItems.length === 1 ? '' : 's'} — tap Speak More to add more, or edit any word.`
    );
    setErrorMsg(null);
    setCanTryOfflineFallback(false);
    setReviewMode('bill');
    setStep('review');
  };

  const {
    supported: voiceSupported,
    isListening,
    errorMessage: voiceError,
    toggleListening
  } = useVoiceSearch(handleSpokenList);

  const matchedMap = useMemo(() => {
    const map: Record<string, Product | null> = {};
    for (const item of items) {
      map[item.id] = findBestProductMatch(item.name, item.unit, item.quantity, products);
    }
    return map;
  }, [items, products]);

  const checkedCount = items.filter((i) => i.checked && i.name.trim()).length;
  const matchedChecked = items.filter((i) => i.checked && i.name.trim() && matchedMap[i.id]);

  if (!isOpen) return null;

  const resetAll = () => {
    setStep('upload');
    setPreviewUrl(null);
    setThumbnailUrl(null);
    setItems([]);
    setSummary('');
    setTypedBillText('');
    setReviewMode('bill');
    setCopiedBill(false);
    setErrorMsg(null);
    setShowPhotoOnMobile(false);
    setOcrStatus('Reading your slip...');
    setOcrProgress(0);
    setCanTryOfflineFallback(false);
  };

  const handleClose = () => {
    onClose();
  };

  const runSmartAiScan = async (dataUrl: string) => {
    setStep('scanning');
    setErrorMsg(null);
    setCanTryOfflineFallback(false);
    setOcrProgress(25);
    setOcrStatus('Reading handwriting & items...');

    const controller = new AbortController();
    const abortTimer = window.setTimeout(() => controller.abort(), 50_000);
    const progressTimer = window.setTimeout(() => {
      setOcrProgress(65);
      setOcrStatus('Typing out weights & names cleanly...');
    }, 1200);

    try {
      const response = await fetch('/api/scan-list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: dataUrl }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => ({}))) as {
        rawText?: string;
        summary?: string;
        items?: ScannedListItem[];
        error?: string;
      };

      if (!response.ok) {
        const cloudReason =
          payload.error ||
          'Cloud slip reader is unavailable right now.';
        // Invalid image format / oversized photo cannot be helped by offline OCR
        if (response.status === 400 || response.status === 413) {
          setErrorMsg(cloudReason);
          setCanTryOfflineFallback(false);
          setStep('upload');
          return;
        }
        // Automatically switch to built-in Offline Reader so customers still get a typed list
        await runOfflineOcr(
          dataUrl,
          `${cloudReason} Switched to the built-in Offline Reader — please double-check every line.`
        );
        return;
      }

      setOcrProgress(100);
      setItems(Array.isArray(payload.items) ? payload.items : []);
      setSummary(
        payload.summary || 'Typed text ready — check and edit any line before sending.'
      );
      setTypedBillText(payload.rawText || '');
      setReviewMode('bill');
      setCopiedBill(false);
      setStep('review');
    } catch (err) {
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      const reason = isTimeout
        ? 'Cloud slip reader took too long.'
        : 'Could not reach the cloud slip reader.';
      await runOfflineOcr(
        dataUrl,
        `${reason} Switched to the built-in Offline Reader — please double-check every line.`
      );
    } finally {
      window.clearTimeout(progressTimer);
      window.clearTimeout(abortTimer);
    }
  };

  const runOfflineOcr = async (dataUrl: string, fallbackNotice?: string) => {
    setStep('scanning');
    setErrorMsg(fallbackNotice || null);
    setCanTryOfflineFallback(false);
    setOcrProgress(4);
    setOcrStatus(
      fallbackNotice ? 'Using built-in Offline Reader...' : 'Starting offline text reader...'
    );

    try {
      const result = await scanListInBrowser(dataUrl, (info) => {
        setOcrStatus(info.status);
        setOcrProgress(info.progress);
      });

      setItems(result.items);
      setSummary(fallbackNotice || result.summary);
      setTypedBillText(result.rawText);
      setReviewMode('bill');
      setCopiedBill(false);
      setStep('review');
    } catch {
      setErrorMsg(
        fallbackNotice ||
          'Could not read text on this photo. Please try a clearer photo or send the photo directly to our shop team.'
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
      const full = await compressImageFile(file, 1400, 0.84);
      const thumb = await compressImageFile(file, 1100, 0.78);
      setPreviewUrl(full.dataUrl);
      setThumbnailUrl(thumb.dataUrl);
      await runSmartAiScan(full.dataUrl);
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
      const thumb = await compressImageFile(file, 1100, 0.78);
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

  const handleSendTypedBillToQuote = () => {
    const cleanText = typedBillText.trim();
    if (!cleanText && !thumbnailUrl) return;
    const payload = cleanText
      ? cleanText
      : '• Order list attached as photo slip (please read the attached image and share rates)';
    onSendToQuote(payload, thumbnailUrl || undefined);
    resetAll();
    onClose();
  };

  const handleCopyTypedBill = async () => {
    const text = typedBillText.trim();
    if (!text) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.focus();
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
      }
      setCopiedBill(true);
      window.setTimeout(() => setCopiedBill(false), 2000);
    } catch {
      // Ignore clipboard permission errors silently
    }
  };

  const handlePrintTypedBill = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/70 p-0 sm:p-4">
      <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

      <div className="relative bg-white w-full sm:max-w-4xl rounded-t-3xl sm:rounded-2xl shadow-2xl border border-stone-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mt-3 sm:hidden" />

        {/* Header */}
        <div className="px-5 py-4 bg-[#05231A] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EBC986]/20 border border-[#EBC986]/40 flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5 text-[#EBC986]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-lg sm:text-2xl font-bold text-[#F5E1B5] leading-tight truncate">
                Photo or Speak Your List
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/85 truncate">
                Turns slips or voice into clean typed text
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Close list scanner"
          >
            <X className="w-6 h-6" />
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
          {/* STEP 1: UPLOAD / CAPTURE / SPEAK */}
          {step === 'upload' && (
            <div className="max-w-2xl mx-auto py-3 sm:py-5 space-y-5">
              {errorMsg && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
                  <div className="space-y-2.5 flex-1">
                    <p className="font-semibold leading-snug">{errorMsg}</p>
                    <div className="flex flex-wrap items-center gap-3">
                      {previewUrl && (
                        <button
                          type="button"
                          onClick={() => runSmartAiScan(previewUrl)}
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-red-900 underline cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Retry</span>
                        </button>
                      )}
                      {previewUrl && canTryOfflineFallback && (
                        <button
                          type="button"
                          onClick={() => runOfflineOcr(previewUrl)}
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#06281E] underline cursor-pointer"
                        >
                          <span>Try Offline Reader</span>
                        </button>
                      )}
                      {thumbnailUrl && (
                        <button
                          type="button"
                          onClick={handleSendCurrentPhotoDirectly}
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#06281E] underline cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          <span>Send photo to shop</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {(isListening || voiceError) && (
                <div
                  role={voiceError ? 'alert' : 'status'}
                  className={`p-3.5 rounded-xl text-sm font-bold flex items-center gap-2.5 ${
                    isListening
                      ? 'bg-emerald-50 text-[#06281E] border border-emerald-300'
                      : 'bg-amber-50 text-amber-950 border border-amber-300'
                  }`}
                >
                  <Mic className="w-5 h-5 shrink-0" />
                  <span>
                    {isListening
                      ? 'Listening... say items like "1 kg kaju, 500 g badam, 2 kg dal"'
                      : voiceError}
                  </span>
                </div>
              )}

              <div className="text-center space-y-1.5">
                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                  How do you want to add your list?
                </h3>
                <p className="text-sm sm:text-base text-stone-600">
                  Tap one big button below. Works for English, Hindi, Urdu &amp; Telugu slips.
                </p>
              </div>

              {/* 3 Big Clear Options: Take Photo | Choose Photo | Speak List */}
              <div className={`grid grid-cols-1 gap-3.5 ${voiceSupported ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="p-5 rounded-2xl bg-[#06281E] hover:bg-[#0b3e2f] text-white flex flex-col items-center justify-center gap-2.5 shadow-md transition-colors active:scale-[0.98] cursor-pointer"
                >
                  <div className="w-13 h-13 rounded-full bg-[#EBC986]/20 flex items-center justify-center">
                    <Camera className="w-7 h-7 text-[#EBC986]" />
                  </div>
                  <div className="text-center">
                    <div className="text-base font-bold">Take Photo</div>
                    <div className="text-xs text-emerald-100/85 mt-0.5">
                      Camera scan
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="p-5 rounded-2xl bg-[#FBF2E4] hover:bg-[#f4e6cf] text-stone-900 border border-[#E6D0AF] flex flex-col items-center justify-center gap-2.5 shadow-xs transition-colors active:scale-[0.98] cursor-pointer"
                >
                  <div className="w-13 h-13 rounded-full bg-[#9A6533]/15 flex items-center justify-center">
                    <ImagePlus className="w-7 h-7 text-[#8B5A2B]" />
                  </div>
                  <div className="text-center">
                    <div className="text-base font-bold">Choose Photo</div>
                    <div className="text-xs text-stone-600 mt-0.5">
                      From gallery
                    </div>
                  </div>
                </button>

                {voiceSupported && (
                  <button
                    type="button"
                    onClick={toggleListening}
                    className={`p-5 rounded-2xl border flex flex-col items-center justify-center gap-2.5 shadow-xs transition-colors active:scale-[0.98] cursor-pointer ${
                      isListening
                        ? 'bg-rose-600 border-rose-700 text-white'
                        : 'bg-[#EBF3EE] hover:bg-emerald-100 border-emerald-300 text-[#06281E]'
                    }`}
                  >
                    <div className={`w-13 h-13 rounded-full flex items-center justify-center ${
                      isListening ? 'bg-white/20' : 'bg-[#06281E]/10'
                    }`}>
                      {isListening ? (
                        <MicOff className="w-7 h-7 text-white" />
                      ) : (
                        <Mic className="w-7 h-7 text-[#06281E]" />
                      )}
                    </div>
                    <div className="text-center">
                      <div className="text-base font-bold">
                        {isListening ? 'Stop Listening' : 'Speak List'}
                      </div>
                      <div className={`text-xs mt-0.5 ${isListening ? 'text-rose-100' : 'text-stone-600'}`}>
                        {isListening ? 'Tap when done' : 'Just say items'}
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {/* Direct photo slip option */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-stone-700 font-medium">
                  Want our staff to read the photo for you directly?
                </p>
                <button
                  type="button"
                  onClick={() => directPhotoInputRef.current?.click()}
                  className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-stone-100 text-[#06281E] border border-stone-300 font-bold text-xs sm:text-sm shadow-2xs transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Photo Directly</span>
                </button>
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
                  <div className="absolute inset-0 bg-[#05231A]/50 flex flex-col items-center justify-center gap-2.5 text-white px-4">
                    <Loader2 className="w-10 h-10 text-[#EBC986] animate-spin" />
                    <span className="text-sm font-bold">{ocrProgress}%</span>
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <h3 className="font-serif text-2xl font-bold text-stone-900">
                  Reading Your Slip...
                </h3>
                <p className="text-sm text-stone-600">{ocrStatus}</p>

                <progress
                  value={ocrProgress}
                  max={100}
                  aria-label="List reading progress"
                  className="w-full h-2.5 rounded-full overflow-hidden accent-[#06281E] [&::-webkit-progress-bar]:bg-stone-200 [&::-webkit-progress-value]:bg-[#06281E] [&::-moz-progress-bar]:bg-[#06281E]"
                />

                {thumbnailUrl && (
                  <button
                    type="button"
                    onClick={handleSendCurrentPhotoDirectly}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#06281E] underline cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Skip waiting &amp; send photo directly</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: REVIEW & EDIT */}
          {step === 'review' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Original Bill Photo (when uploaded) */}
              <div className="lg:col-span-4 space-y-3 no-print">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-600">
                    {previewUrl ? 'Original Photo' : 'Your Voice List'}
                  </span>
                  <div className="flex items-center gap-2.5">
                    {previewUrl && (
                      <button
                        type="button"
                        onClick={() => setShowPhotoOnMobile((prev) => !prev)}
                        className="lg:hidden inline-flex items-center gap-1 text-xs font-bold text-[#06281E] cursor-pointer"
                      >
                        {showPhotoOnMobile ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        <span>{showPhotoOnMobile ? 'Hide' : 'View'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetAll}
                      className="inline-flex items-center gap-1 text-xs font-bold text-stone-600 hover:text-stone-900 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Start Over</span>
                    </button>
                  </div>
                </div>

                {previewUrl && (
                  <button
                    type="button"
                    onClick={() => setIsLightboxOpen(true)}
                    className={`${
                      showPhotoOnMobile ? 'block' : 'hidden'
                    } lg:block w-full relative rounded-xl overflow-hidden border border-stone-200 hover:border-[#06281E] bg-stone-100 shadow-xs cursor-pointer group focus:outline-none focus:ring-2 focus:ring-[#06281E]`}
                    aria-label="Open full-size bill photo"
                  >
                    <img
                      src={previewUrl}
                      alt="Original bill photo"
                      className="w-full max-h-[26rem] object-contain bg-stone-900/5"
                    />
                    <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-[#05231A]/90 text-[#F5E1B5] text-xs font-bold inline-flex items-center gap-1 shadow-xs">
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>Zoom</span>
                    </span>
                  </button>
                )}

                <div className="p-3.5 rounded-xl bg-[#EBF3EE] border border-emerald-900/15 text-xs sm:text-sm text-stone-800">
                  <p className="font-semibold text-[#06281E]">{summary}</p>
                </div>

                {thumbnailUrl && (
                  <button
                    type="button"
                    onClick={handleSendCurrentPhotoDirectly}
                    className="w-full py-2.5 px-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-4 h-4 text-[#06281E]" />
                    <span>Send photo only</span>
                  </button>
                )}
              </div>

              {/* Right: Typed Digital Bill (Default) + Match to Cart */}
              <div className="lg:col-span-8 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 no-print">
                  <div className="inline-flex p-1 rounded-xl bg-stone-100 border border-stone-200">
                    <button
                      type="button"
                      onClick={() => setReviewMode('bill')}
                      className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                        reviewMode === 'bill'
                          ? 'bg-white text-[#06281E] shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Typed List
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewMode('match')}
                      className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                        reviewMode === 'match'
                          ? 'bg-white text-[#06281E] shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Add to Cart ({matchedChecked.length})
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {typedBillText.trim().length >= 3 && (
                      <button
                        type="button"
                        disabled={cleaningList}
                        onClick={handleSmartCleanList}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border border-[#C59B27]/50 bg-[#FBF2E4] hover:bg-[#f4e6cf] text-[#06281E] disabled:opacity-60 transition-colors cursor-pointer"
                        title="Clean messy English, Urdu, Hindi, or Telugu text into cart-ready items"
                      >
                        {cleaningList ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Wand2 className="w-4 h-4 text-[#8B6B16]" />
                        )}
                        <span>{cleaningList ? 'Cleaning...' : 'Smart Clean'}</span>
                      </button>
                    )}

                    {voiceSupported && (
                      <button
                        type="button"
                        onClick={toggleListening}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
                          isListening
                            ? 'bg-rose-600 border-rose-700 text-white'
                            : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-[#06281E]'
                        }`}
                      >
                        {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        <span>{isListening ? 'Stop' : 'Speak More'}</span>
                      </button>
                    )}

                    {reviewMode === 'match' && (
                      <button
                        type="button"
                        onClick={addBlankItem}
                        className="inline-flex items-center gap-1 px-2.5 py-2 text-xs sm:text-sm font-bold text-[#06281E] hover:underline cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Line</span>
                      </button>
                    )}
                  </div>
                </div>

                {(isListening || voiceError) && (
                  <div
                    role={voiceError ? 'alert' : 'status'}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 no-print ${
                      isListening
                        ? 'bg-emerald-50 text-[#06281E] border border-emerald-300'
                        : 'bg-amber-50 text-amber-950 border border-amber-300'
                    }`}
                  >
                    <Mic className="w-4 h-4 shrink-0" />
                    <span>
                      {isListening
                        ? 'Listening... say item and weight (e.g. "1 kg sugar, 500 g kaju")'
                        : voiceError}
                    </span>
                  </div>
                )}

                {reviewMode === 'bill' ? (
                  <div
                    id="az-scanned-bill-print"
                    className="rounded-2xl border border-stone-300 bg-white shadow-xs overflow-hidden"
                  >
                    <div className="px-5 py-3.5 border-b border-dashed border-stone-300 bg-[#FAF9F5] flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-lg sm:text-xl font-bold text-[#06281E] leading-tight">
                          {SHOP_INFO.name}
                        </h3>
                        <p className="text-xs text-stone-600 mt-0.5">{SHOP_INFO.address}</p>
                      </div>
                      <div className="text-left sm:text-right text-xs text-stone-600 font-mono">
                        <div className="font-sans font-bold uppercase tracking-wider text-stone-800">
                          Typed List
                        </div>
                        <div className="mt-0.5">
                          {new Date().toLocaleDateString('en-IN')}
                        </div>
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 bg-white">
                      <label htmlFor="typed-digital-bill" className="sr-only">
                        Editable digital bill text
                      </label>
                      <textarea
                        id="typed-digital-bill"
                        value={typedBillText}
                        onChange={(e) => setTypedBillText(e.target.value)}
                        rows={12}
                        placeholder="Tap inside to edit or tap Speak More to add items..."
                        spellCheck={false}
                        className="w-full min-h-[18rem] p-4 rounded-xl border border-stone-200 focus:border-[#06281E] focus:ring-2 focus:ring-[#06281E]/20 focus:outline-none bg-[#FFFEFA] text-stone-900 font-mono text-sm leading-relaxed resize-y print:hidden"
                      />
                      <pre className="hidden print:block whitespace-pre-wrap font-mono text-sm leading-relaxed text-stone-900">
                        {typedBillText || '(Empty list)'}
                      </pre>
                    </div>

                    <div className="px-5 py-2.5 border-t border-dashed border-stone-300 bg-[#FAF9F5] flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                      <span>Editable copy — check every line before sending.</span>
                      <span className="font-mono">
                        {SHOP_INFO.phones[0]}
                      </span>
                    </div>
                  </div>
                ) : (
                  items.length === 0 ? (
                    <div className="p-8 rounded-xl border border-dashed border-stone-300 text-center space-y-3 bg-stone-50">
                      <p className="text-sm text-stone-700">
                        No items matched yet. Go back to Typed List or add a line here.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReviewMode('bill')}
                          className="px-4 py-2.5 rounded-xl bg-[#06281E] text-white text-sm font-bold cursor-pointer"
                        >
                          Back to Typed List
                        </button>
                        <button
                          type="button"
                          onClick={addBlankItem}
                          className="px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm font-bold cursor-pointer"
                        >
                          Add Item
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <p className="text-xs sm:text-sm text-stone-600 font-medium">
                        {checkedCount} item{checkedCount === 1 ? '' : 's'} checked
                      </p>
                      {items.map((item) => {
                        const matched = matchedMap[item.id];
                        return (
                          <div
                            key={item.id}
                            className={`p-3 rounded-xl border transition-colors ${
                              item.checked
                                ? 'bg-white border-stone-200'
                                : 'bg-stone-50 border-stone-200 opacity-60'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <button
                                type="button"
                                onClick={() => updateItem(item.id, { checked: !item.checked })}
                                aria-label={item.checked ? 'Uncheck item' : 'Check item'}
                                className={`mt-2 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                  item.checked
                                    ? 'bg-[#06281E] border-[#06281E] text-[#EBC986]'
                                    : 'bg-white border-stone-300'
                                }`}
                              >
                                {item.checked && <Check className="w-4 h-4" />}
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
                                    className="col-span-12 sm:col-span-7 px-3 py-2 text-sm font-semibold bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E] focus:bg-white text-stone-900"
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
                                    className="col-span-5 sm:col-span-2 px-2.5 py-2 text-sm font-mono font-bold text-center bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E] focus:bg-white text-stone-900"
                                  />
                                  <select
                                    value={item.unit}
                                    onChange={(e) =>
                                      updateItem(item.id, { unit: e.target.value, uncertain: false })
                                    }
                                    className="col-span-7 sm:col-span-3 px-2 py-2 text-sm font-medium bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E] focus:bg-white text-stone-900"
                                  >
                                    {UNIT_OPTIONS.map((u) => (
                                      <option key={u} value={u}>
                                        {u}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                {matched && (
                                  <div className="text-xs text-[#06281E] font-semibold">
                                    Match: {matched.shortName || matched.name} ({matched.packageSize}) ·{' '}
                                    <span className="font-mono font-bold">
                                      ₹{matched.price.toLocaleString('en-IN')}
                                    </span>
                                  </div>
                                )}
                                {item.uncertain && (
                                  <div className="text-xs text-amber-800 font-semibold">
                                    Please double-check this line
                                  </div>
                                )}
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
                  )
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar */}
        {step === 'review' && reviewMode === 'bill' && (
          <div className="px-5 py-4 border-t border-stone-200 bg-[#FAF9F5] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0 no-print">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyTypedBill}
                disabled={!typedBillText.trim()}
                className="flex-1 sm:flex-none py-3 px-4 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 disabled:opacity-50 text-stone-800 font-bold text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedBill ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-stone-600" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePrintTypedBill}
                disabled={!typedBillText.trim()}
                className="flex-1 sm:flex-none py-3 px-4 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 disabled:opacity-50 text-stone-800 font-bold text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 text-stone-600" />
                <span>Print</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleSendTypedBillToQuote}
              disabled={!typedBillText.trim() && !thumbnailUrl}
              className="py-3 px-5 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-50 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#EBC986]" />
              <span>Send List to Shop</span>
            </button>
          </div>
        )}

        {step === 'review' && reviewMode === 'match' && items.length > 0 && (
          <div className="px-5 py-4 border-t border-stone-200 bg-[#FAF9F5] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0 no-print">
            <button
              type="button"
              onClick={handleSendListToQuote}
              disabled={checkedCount === 0}
              className="flex-1 py-3 px-4 rounded-xl bg-[#FBF2E4] hover:bg-[#f2e2c8] disabled:opacity-50 text-[#05231A] border border-[#E0C7A0] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#9A6533]" />
              <span>Send to Shop</span>
            </button>

            <button
              type="button"
              onClick={handleAddMatched}
              disabled={matchedChecked.length === 0}
              className="flex-1 py-3 px-4 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4 text-[#EBC986]" />
              <span>
                Add {matchedChecked.length} Item{matchedChecked.length === 1 ? '' : 's'} to Cart
              </span>
            </button>
          </div>
        )}
      </div>

      {previewUrl && (
        <BillPhotoLightbox
          isOpen={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          imageUrl={previewUrl}
          title="Original Uploaded Bill Photo"
          subtitle="Review full image alongside your typed list"
          digitalBillText={typedBillText}
          downloadName="uploaded-bill.jpg"
        />
      )}
    </div>
  );
};
