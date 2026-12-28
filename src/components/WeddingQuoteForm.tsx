import React, { useRef, useState } from 'react';
import { Send, FileText, CheckCircle2, Calendar, Users, Phone, MapPin, User, X, MessageSquareQuote, Camera, ImagePlus, ZoomIn } from 'lucide-react';
import { CustomerProfile, QuoteFormData, WeddingQuoteRecord } from '../types';
import { BillPhotoLightbox } from './BillPhotoLightbox';

interface WeddingQuoteFormProps {
  initialText?: string;
  initialGuests?: number;
  initialMenu?: string;
  initialPhoto?: string;
  customerProfile?: CustomerProfile | null;
  onSubmitQuote?: (quote: WeddingQuoteRecord) => void;
  onViewQuotes?: () => void;
  onOpenScanner?: () => void;
}

export const WeddingQuoteForm: React.FC<WeddingQuoteFormProps> = React.memo(({
  initialText = '',
  initialGuests = 300,
  initialMenu = 'Royal Dum Biryani Feast',
  initialPhoto,
  customerProfile,
  onSubmitQuote,
  onViewQuotes,
  onOpenScanner
}) => {
  const [formData, setFormData] = useState<QuoteFormData>({
    fullName: '',
    phoneNumber: '',
    email: '',
    eventDate: '',
    guestCount: initialGuests,
    menuType: initialMenu,
    deliveryLocation: '',
    customGroceryList: initialText,
    preferredCallTime: 'morning',
    urgentDispatch: false
  });

  const [submittedRecord, setSubmittedRecord] = useState<WeddingQuoteRecord | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [attachedPhoto, setAttachedPhoto] = useState<string | undefined>(initialPhoto);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string; text?: string } | null>(null);
  const directPhotoInputRef = useRef<HTMLInputElement>(null);

  const handleDirectBillUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setValidationError('Please select a JPG, PNG, or WebP bill photo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1100;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        setAttachedPhoto(canvas.toDataURL('image/jpeg', 0.78));
        setValidationError(null);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Sync if parent updates initialText or initialPhoto
  React.useEffect(() => {
    if (initialText) {
      setFormData(prev => ({
        ...prev,
        customGroceryList: initialText,
        guestCount: initialGuests || prev.guestCount,
        menuType: initialMenu || prev.menuType
      }));
    }
  }, [initialText, initialGuests, initialMenu]);

  React.useEffect(() => {
    if (initialPhoto) {
      setAttachedPhoto(initialPhoto);
    }
  }, [initialPhoto]);

  React.useEffect(() => {
    if (!customerProfile) return;
    setFormData((prev) => ({
      ...prev,
      fullName: prev.fullName.trim() ? prev.fullName : customerProfile.fullName || '',
      phoneNumber: prev.phoneNumber.trim() ? prev.phoneNumber : customerProfile.phone || '',
      email: prev.email.trim() ? prev.email : customerProfile.email || '',
      deliveryLocation: prev.deliveryLocation.trim()
        ? prev.deliveryLocation
        : customerProfile.address || customerProfile.deliveryLocation || '',
    }));
  }, [customerProfile]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
    setValidationError(null);
  };

  const insertSampleCatererList = () => {
    const sample = `SAMPLE WEDDING CATERING RAW MATERIALS LIST:
- 1121 XXL Basmati Rice: 4 Sacks (100 kg total)
- Pure Desi Cow Ghee: 1 x 15L Commercial Tin
- Refined Sunflower Cooking Oil: 2 x 15L Tins
- Grade W320 Whole Cashews: 1 x 10kg Vacuum Crate
- California Almonds: 1 x 10kg Event Box
- Kashmiri Kesar (Saffron): 25g Presentation Tin
- Whole Shahi Garam Masala Mix: 5 kg Potli (Cinnamon, Green Cardamom, Cloves, Mace, Star Anise)
- M-30 Crystal Sugar: 1 x 50kg HDPE Sack
- Kolhapuri Pure Jaggery: 10 kg
- Tata Vacuum Salt: 1 Bag (25 kg)`;
    setFormData(prev => ({ ...prev, customGroceryList: sample }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.phoneNumber.trim()) {
      setValidationError('Please provide your name and contact phone number so our wedding team can confirm your quote.');
      return;
    }
    if (!formData.eventDate) {
      setValidationError('Please select the proposed event or delivery date.');
      return;
    }

    const ref = `AZ-WED-${Math.floor(100000 + Math.random() * 900000)}`;
    const record: WeddingQuoteRecord = {
      id: ref,
      createdAt: new Date().toISOString(),
      fullName: formData.fullName,
      phoneNumber: formData.phoneNumber,
      eventDate: formData.eventDate,
      guestCount: formData.guestCount,
      menuType: formData.menuType,
      deliveryLocation: formData.deliveryLocation || 'Venue details to be verified',
      customGroceryList: formData.customGroceryList || 'Standard function catering essentials list',
      urgentDispatch: formData.urgentDispatch,
      status: 'Received',
      estimatedCost: 0,
      attachedListPhoto: attachedPhoto,
      source: attachedPhoto ? 'scanned-photo' : 'manual'
    };

    if (onSubmitQuote) {
      onSubmitQuote(record);
    }
    setSubmittedRecord(record);
  };

  return (
    <section id="wedding-quote" className="py-10 sm:py-16 bg-[#FAF9F5] border-b border-stone-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-amber-100 text-amber-900 border border-amber-300/80 text-xs font-semibold uppercase tracking-wider">
            <MessageSquareQuote className="w-3.5 h-3.5 text-amber-700" />
            <span>Dedicated Wedding &amp; Banquet Desk</span>
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-emerald-950 tracking-tight">
            Request Official Wedding Bulk Quote
          </h2>

          <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
            Paste your caterer's grocery list or scan a slip. Prices are never auto-calculated—our team shares your personalized custom quote directly within 2 hours. <strong>Delivery available anywhere in Hyderabad</strong> for functions &amp; events.
          </p>
        </div>

        {/* Validation alert */}
        {validationError && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-medium">
            {validationError}
          </div>
        )}

        {/* Form Container */}
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-stone-200 shadow-md p-6 sm:p-10 space-y-8">
          
          {/* Section 1: Event & Delivery Details */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-900 pb-3 border-b border-stone-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-800" />
              <span>Event &amp; Venue Specifications</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-5">
              {/* Event Date */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-stone-800 block">
                  Event / Delivery Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name="eventDate"
                  required
                  value={formData.eventDate}
                  onChange={handleChange}
                  className="w-full px-4 py-3 text-sm bg-stone-50 border-2 border-stone-300 rounded-xl focus:ring-2 focus:ring-[#06281E] focus:outline-none"
                />
              </div>

              {/* Guest Count */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-stone-800 block">
                  Estimated Guest Count <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    name="guestCount"
                    min={25}
                    max={5000}
                    value={formData.guestCount}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 text-sm font-mono font-bold bg-stone-50 border-2 border-stone-300 rounded-xl focus:ring-2 focus:ring-[#06281E] focus:outline-none"
                    placeholder="e.g. 500"
                  />
                </div>
              </div>

              {/* Menu Type */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-stone-800 block">
                  Menu Style
                </label>
                <select
                  name="menuType"
                  value={formData.menuType}
                  onChange={handleChange}
                  className="w-full px-4 py-3 text-sm bg-stone-50 border-2 border-stone-300 rounded-xl focus:ring-2 focus:ring-[#06281E] focus:outline-none"
                >
                  <option value="Royal Dum Biryani Feast">Royal Dum Biryani Feast</option>
                  <option value="Traditional North Indian Wedding">Traditional North Indian Wedding</option>
                  <option value="South Indian Kalyanam Feast">South Indian Kalyanam Feast</option>
                  <option value="Multi-Cuisine Reception Buffet">Multi-Cuisine Reception Buffet</option>
                  <option value="Catering Raw Material Supply Only">Catering Raw Material Supply Only</option>
                </select>
              </div>
            </div>

            {/* Venue Delivery Address */}
            <div className="mt-5 space-y-1.5">
              <label className="text-sm font-bold text-stone-800 block">
                Banquet Hall, Farmhouse or Delivery Address
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  name="deliveryLocation"
                  value={formData.deliveryLocation}
                  onChange={handleChange}
                  placeholder="e.g. Function Hall near Falaknuma / Shah Ali Banda, Hyderabad"
                  className="w-full pl-10 pr-4 py-3 text-sm bg-stone-50 border-2 border-stone-300 rounded-xl focus:ring-2 focus:ring-[#06281E] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Custom Grocery List Textarea */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
              <h3 className="text-sm font-bold uppercase tracking-wider text-stone-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-800" />
                <span>Custom Grocery &amp; Caterer List</span>
              </h3>

              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  ref={directPhotoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleDirectBillUpload}
                  className="hidden"
                />
                {onOpenScanner && (
                  <button
                    type="button"
                    onClick={onOpenScanner}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Convert Bill to Text</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => directPhotoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FBF2E4] hover:bg-[#f3e3c9] text-[#06281E] border-2 border-[#E0C7A0] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4 text-[#8B5A2B]" />
                  <span>Upload Bill Photo</span>
                </button>
                <button
                  type="button"
                  onClick={insertSampleCatererList}
                  className="text-xs sm:text-sm text-emerald-800 hover:text-emerald-950 font-bold underline cursor-pointer px-1"
                >
                  Insert Sample Slip
                </button>
                {formData.customGroceryList && (
                  <>
                    <span className="text-stone-300">|</span>
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, customGroceryList: '' }))}
                      className="text-xs sm:text-sm font-semibold text-stone-500 hover:text-stone-800 cursor-pointer"
                    >
                      Clear
                    </button>
                  </>
                )}
              </div>
            </div>

            {attachedPhoto && (
              <div className="mt-3 p-3.5 rounded-xl bg-[#EBF3EE] border-2 border-emerald-900/20 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxImage({
                      url: attachedPhoto,
                      title: 'Attached Bill Photo',
                      text: formData.customGroceryList
                    })
                  }
                  className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
                >
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-stone-300 bg-white shrink-0">
                    <img
                      src={attachedPhoto}
                      alt="Attached handwritten list slip"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-0 bg-stone-950/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-4 h-4 text-white" />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#06281E] group-hover:underline">Bill / list photo attached (click to view)</p>
                    <p className="text-xs text-stone-600">
                      Both the real photo and typed list will be sent to the owner dashboard.
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setAttachedPhoto(undefined)}
                  className="p-2 text-stone-500 hover:text-red-600 rounded-lg hover:bg-white transition-colors cursor-pointer shrink-0"
                  aria-label="Remove attached photo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="mt-3 space-y-2">
              <p className="text-xs sm:text-sm text-stone-600">
                Scan your handwritten slip above, or paste your cook/bawarchi's raw material list below:
              </p>
              <textarea
                name="customGroceryList"
                rows={6}
                value={formData.customGroceryList}
                onChange={handleChange}
                placeholder="Example:&#10;• 4 Sacks of 25kg Royal Basmati 1121&#10;• 2 Tins (15L) Pure Cow Ghee&#10;• 10kg Whole Cashews W320&#10;• 5kg Biryani Whole Garam Masala Mix&#10;• 25g Kashmiri Kesar"
                className="w-full p-4 font-mono text-sm bg-stone-50 border-2 border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none leading-relaxed"
              ></textarea>
            </div>
          </div>

          {/* Section 3: Contact Details */}
          <div>
            <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-stone-900 pb-3 border-b border-stone-100 flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-800" />
              <span>Contact &amp; Coordination</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-stone-800 block">
                  Your Full Name / Event Host <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="fullName"
                  required
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="e.g. Mohd. Imran / Abdul Rahman"
                  className="w-full px-4 py-3 text-sm bg-stone-50 border-2 border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-bold text-stone-800 block">
                  WhatsApp / Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    name="phoneNumber"
                    required
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    placeholder="e.g. +91 74161 88179"
                    className="w-full pl-10 pr-4 py-3 text-sm font-mono bg-stone-50 border-2 border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs sm:text-sm text-stone-600">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  name="urgentDispatch"
                  checked={formData.urgentDispatch}
                  onChange={handleChange}
                  className="rounded text-emerald-800 focus:ring-emerald-700 accent-emerald-800 w-5 h-5"
                />
                <span className="font-bold text-amber-900">
                  Urgent: Need delivery within 48 hours for immediate function
                </span>
              </label>

              <span className="text-stone-500">
                Strict Privacy: We never spam or sell client phone numbers.
              </span>
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-stone-600 text-center sm:text-left">
              No automatic prices are calculated online—Aziz&amp;co. contacts you with personal rates and delivery slot.
            </p>

            <button
              type="submit"
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] font-bold text-base shadow-md transition-colors active:scale-98 cursor-pointer flex items-center justify-center gap-2"
            >
              <Send className="w-5 h-5 text-[#EBC986]" />
              <span>Send List &amp; Get Quote</span>
            </button>
          </div>

        </form>

        {/* Modal: Official In-App Quotation Confirmation */}
        {submittedRecord && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70">
            <div className="bg-white rounded-2xl max-w-xl w-full border border-stone-200 shadow-2xl p-6 sm:p-8 space-y-6 relative max-h-[90vh] overflow-y-auto">
              
              <button
                onClick={() => setSubmittedRecord(null)}
                className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-800 rounded-full hover:bg-stone-100 transition-colors cursor-pointer"
                aria-label="Close quote modal"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-800 shrink-0">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-bold text-stone-900">
                    Wedding Quote Logged in App!
                  </h3>
                  <p className="text-xs text-stone-500 font-mono">
                    Reference ID: <span className="font-bold text-emerald-950">{submittedRecord.id}</span>
                  </p>
                </div>
              </div>

              {/* Quotation Slip Preview */}
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs space-y-2.5 font-sans">
                <div className="flex justify-between border-b border-stone-200 pb-2">
                  <span className="text-stone-500">Client Name:</span>
                  <span className="font-bold text-stone-900">{submittedRecord.fullName}</span>
                </div>
                <div className="flex justify-between border-b border-stone-200 pb-2">
                  <span className="text-stone-500">Contact Number:</span>
                  <span className="font-mono text-stone-900">{submittedRecord.phoneNumber}</span>
                </div>
                <div className="flex justify-between border-b border-stone-200 pb-2">
                  <span className="text-stone-500">Event Date:</span>
                  <span className="font-medium text-stone-900">{submittedRecord.eventDate}</span>
                </div>
                <div className="flex justify-between border-b border-stone-200 pb-2">
                  <span className="text-stone-500">Guest Count / Style:</span>
                  <span className="font-medium text-stone-900">{submittedRecord.guestCount} Guests · {submittedRecord.menuType}</span>
                </div>
                {submittedRecord.deliveryLocation && (
                  <div className="flex justify-between border-b border-stone-200 pb-2">
                    <span className="text-stone-500">Delivery Venue:</span>
                    <span className="text-stone-800 text-right">{submittedRecord.deliveryLocation}</span>
                  </div>
                )}
                {submittedRecord.attachedListPhoto && (
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxImage({
                        url: submittedRecord.attachedListPhoto!,
                        title: `Bill Photo · ${submittedRecord.id}`,
                        text: submittedRecord.customGroceryList
                      })
                    }
                    className="w-full flex items-center gap-3 p-2 rounded-lg bg-white border border-stone-200 hover:border-[#06281E] text-left cursor-pointer"
                  >
                    <img
                      src={submittedRecord.attachedListPhoto}
                      alt="Uploaded bill slip"
                      className="w-12 h-12 rounded object-cover border border-stone-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="font-bold text-[#06281E] block">Original bill photo saved</span>
                      <span className="text-[11px] text-stone-500">Tap to view full-size image</span>
                    </div>
                  </button>
                )}
                <div className="pt-1">
                  <span className="text-stone-500 block mb-1 font-semibold">Catering Grocery List:</span>
                  <pre className="p-2.5 bg-white rounded border border-stone-200 font-mono text-[11px] whitespace-pre-wrap max-h-36 overflow-y-auto text-stone-800">
                    {submittedRecord.customGroceryList}
                  </pre>
                </div>
              </div>

              {/* In-App Actions */}
              <div className="space-y-2.5">
                {onViewQuotes && (
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRecord(null);
                      onViewQuotes();
                    }}
                    className="w-full py-3.5 px-4 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    <span>View in My In-App Quotes Ledger</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full py-2.5 px-4 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Print / Save Official Quotation PDF
                </button>

                <button
                  type="button"
                  onClick={() => setSubmittedRecord(null)}
                  className="w-full py-2 text-xs text-stone-500 hover:text-stone-800 font-medium cursor-pointer"
                >
                  Return to Store
                </button>
              </div>

            </div>
          </div>
        )}

      </div>

      {lightboxImage && (
        <BillPhotoLightbox
          isOpen={Boolean(lightboxImage)}
          onClose={() => setLightboxImage(null)}
          imageUrl={lightboxImage.url}
          title={lightboxImage.title}
          digitalBillText={lightboxImage.text}
          downloadName="attached-bill-photo.jpg"
        />
      )}
    </section>
  );
});
