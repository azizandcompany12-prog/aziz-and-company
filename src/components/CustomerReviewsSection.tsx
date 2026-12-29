import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Star, PenLine, CheckCircle2, X, MapPin, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { StoreReview } from '../types';
import { ORDER_REVIEW_TYPES } from '../data/starterReviews';

interface CustomerReviewsSectionProps {
  reviews: StoreReview[];
  displayCount?: number;
  onSubmitReview: (
    review: Omit<StoreReview, 'isStarter'>
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
  defaultName?: string;
  defaultArea?: string;
}

export const CustomerReviewsSection: React.FC<CustomerReviewsSectionProps> = ({
  reviews,
  displayCount = 3,
  onSubmitReview,
  defaultName = '',
  defaultArea = '',
}) => {
  const safeDisplayCount = Math.max(1, Math.min(50, Math.round(displayCount || 3)));
  const [formOpen, setFormOpen] = useState(false);
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const dragStateRef = useRef<{ dragging: boolean; startX: number; scrollLeft: number }>({
    dragging: false,
    startX: 0,
    scrollLeft: 0,
  });

  useEffect(() => {
    setActiveSlide(0);
    if (sliderRef.current) {
      sliderRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [safeDisplayCount, reviews.length]);
  const [authorName, setAuthorName] = useState(defaultName);
  const [area, setArea] = useState(defaultArea);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [orderType, setOrderType] = useState<StoreReview['orderType']>('Daily Kirana');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState(false);

  const stats = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return { total: 0, avg: 0, counts: [0, 0, 0, 0, 0] };
    }
    const counts = [0, 0, 0, 0, 0];
    let sum = 0;
    for (const r of reviews) {
      const clamped = Math.max(1, Math.min(5, Math.round(r.rating)));
      sum += clamped;
      counts[clamped - 1] += 1;
    }
    return {
      total,
      avg: Math.round((sum / total) * 10) / 10,
      counts,
    };
  }, [reviews]);

  // Slider displays every review horizontally (owner's displayCount controls slide sizing/grouping)
  const slideReviews = reviews;
  const desktopCols = Math.max(1, Math.min(4, safeDisplayCount));
  const cardWidthClass =
    desktopCols === 1
      ? 'w-[92%] sm:w-[70%] lg:w-[60%]'
      : desktopCols === 2
        ? 'w-[86%] sm:w-[48%] lg:w-[48.5%]'
        : desktopCols === 4
          ? 'w-[86%] sm:w-[47%] lg:w-[23.6%]'
          : 'w-[86%] sm:w-[47%] lg:w-[31.8%]';

  const scrollToSlide = (index: number) => {
    const el = sliderRef.current;
    if (!el || slideReviews.length === 0) return;
    const clamped = Math.max(0, Math.min(slideReviews.length - 1, index));
    const card = el.children[clamped] as HTMLElement | undefined;
    if (card) {
      el.scrollTo({ left: card.offsetLeft, behavior: 'smooth' });
      setActiveSlide(clamped);
    }
  };

  const handleSliderScroll = () => {
    const el = sliderRef.current;
    if (!el || el.children.length === 0) return;
    const scrollLeft = el.scrollLeft;
    let closestIdx = 0;
    let minDiff = Infinity;
    for (let i = 0; i < el.children.length; i++) {
      const child = el.children[i] as HTMLElement;
      const diff = Math.abs(child.offsetLeft - scrollLeft);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = i;
      }
    }
    if (closestIdx !== activeSlide) setActiveSlide(closestIdx);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = sliderRef.current;
    if (!el) return;
    dragStateRef.current = {
      dragging: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.dragging || !sliderRef.current) return;
    e.preventDefault();
    const x = e.pageX - sliderRef.current.offsetLeft;
    const walk = (x - dragStateRef.current.startX) * 1.1;
    sliderRef.current.scrollLeft = dragStateRef.current.scrollLeft - walk;
  };

  const stopDragging = () => {
    dragStateRef.current.dragging = false;
  };

  const handleOpenForm = () => {
    if (!authorName && defaultName) setAuthorName(defaultName);
    if (!area && defaultArea) setArea(defaultArea);
    setSubmittedMsg(false);
    setErrorMsg('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = authorName.trim();
    const cleanComment = comment.trim();
    if (cleanName.length < 2) {
      setErrorMsg('Please enter your name (at least 2 letters).');
      return;
    }
    if (cleanComment.length < 8) {
      setErrorMsg('Please write a short review (at least 8 characters).');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    const newReview: Omit<StoreReview, 'isStarter'> = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      authorName: cleanName.slice(0, 60),
      area: area.trim().slice(0, 60) || undefined,
      rating: Math.max(1, Math.min(5, rating)),
      orderType,
      comment: cleanComment.slice(0, 600),
      createdAt: new Date().toISOString(),
    };

    const res = await onSubmitReview(newReview);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.errorMessage || 'Could not post your review right now.');
      return;
    }

    setSubmittedMsg(true);
    setComment('');
    setRating(5);
    setFormOpen(false);
  };

  const activeStar = hoverRating || rating;

  return (
    <section
      id="customer-reviews"
      aria-labelledby="reviews-heading"
      className="bg-[#FAF7F2] border-t border-stone-200/80 py-12 sm:py-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Summary Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B6B16] font-bold">
              Customer Reviews
            </p>
            <h2
              id="reviews-heading"
              className="font-serif text-2xl sm:text-3xl font-bold text-[#06281E] tracking-tight"
            >
              Trusted by Hyderabad Families &amp; Hosts
            </h2>
            <p className="text-sm text-stone-600">
              Honest feedback from shoppers ordering daily kirana, dry fruits, and function bulk supplies.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            {stats.total > 0 && (
              <div className="bg-white rounded-2xl border border-stone-200 px-5 py-3.5 flex items-center gap-5 shadow-2xs">
                <div className="text-center shrink-0">
                  <div className="font-serif text-3xl font-bold text-[#06281E] tabular-nums leading-none">
                    {stats.avg.toFixed(1)}
                  </div>
                  <div className="flex items-center justify-center gap-0.5 mt-1.5" aria-label={`${stats.avg} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          n <= Math.round(stats.avg)
                            ? 'text-[#C59B27] fill-[#C59B27]'
                            : 'text-stone-300'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="text-[11px] text-stone-500 mt-1 font-medium tabular-nums">
                    {stats.total} {stats.total === 1 ? 'review' : 'reviews'}
                  </div>
                </div>

                <div className="w-28 sm:w-32 space-y-1 border-l border-stone-100 pl-4">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = stats.counts[star - 1];
                    const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                    return (
                      <div key={star} className="flex items-center gap-1.5 text-[10px] text-stone-500">
                        <span className="w-3 font-mono font-semibold text-stone-700">{star}</span>
                        <div className="flex-1 h-1.5 rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className="h-full bg-[#C59B27] rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-5 text-right font-mono tabular-nums">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenForm}
              className="px-5 py-3.5 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <PenLine className="w-4 h-4" />
              <span>Write a Review</span>
            </button>
          </div>
        </div>

        {/* Success confirmation */}
        {submittedMsg && !formOpen && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 px-4 py-3 text-sm font-medium flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>Thank you! Your review is now live for other shoppers to see.</span>
          </div>
        )}

        {/* Inline Review Form */}
        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-[#C59B27]/40 p-5 sm:p-6 shadow-sm space-y-4 max-w-2xl"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-100">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#06281E]">
                  Share Your Experience
                </h3>
                <p className="text-xs text-stone-500">
                  Your review helps Hyderabad families shop with confidence.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
                aria-label="Close review form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-stone-700 block">Your Rating</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onMouseEnter={() => setHoverRating(n)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(n)}
                    className="p-1 cursor-pointer transition-transform hover:scale-110"
                    aria-label={`Rate ${n} out of 5 stars`}
                  >
                    <Star
                      className={`w-7 h-7 ${
                        n <= activeStar
                          ? 'text-[#C59B27] fill-[#C59B27]'
                          : 'text-stone-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs font-semibold text-stone-600">
                  {activeStar === 5
                    ? 'Excellent'
                    : activeStar === 4
                      ? 'Very Good'
                      : activeStar === 3
                        ? 'Good'
                        : activeStar === 2
                          ? 'Fair'
                          : 'Needs Improvement'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1 text-xs">
                <span className="font-bold text-stone-700">Your Name *</span>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g. Ayesha Khan"
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-stone-50 text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-bold text-stone-700">Area (Optional)</span>
                <input
                  type="text"
                  maxLength={60}
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Jahanuma"
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-stone-50 text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-bold text-stone-700">What did you order?</span>
                <select
                  value={orderType}
                  onChange={(e) => setOrderType(e.target.value as StoreReview['orderType'])}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-stone-50 text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                >
                  {ORDER_REVIEW_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="space-y-1 text-xs block">
              <span className="font-bold text-stone-700">Your Review *</span>
              <textarea
                required
                rows={3}
                maxLength={600}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Tell others about product quality, pricing, and delivery experience..."
                className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-stone-50 text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#06281E] resize-none"
              />
            </label>

            {errorMsg && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 font-medium">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-60 text-[#F5E1B5] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? 'Posting...' : 'Post Review'}</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setFormOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-semibold hover:bg-stone-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Swipeable Reviews Slider */}
        {slideReviews.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
            <p className="font-serif text-lg font-bold text-[#06281E]">No reviews yet</p>
            <p className="text-xs text-stone-500">Be the first to share your experience with Aziz&amp;co.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative">
              <div
                ref={sliderRef}
                onScroll={handleSliderScroll}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={stopDragging}
                onMouseLeave={stopDragging}
                aria-label="Customer reviews slider"
                className="flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 cursor-grab active:cursor-grabbing select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {slideReviews.map((review) => (
                  <article
                    key={review.id}
                    className={`${cardWidthClass} shrink-0 snap-start bg-white rounded-2xl border border-stone-200/90 p-5 flex flex-col justify-between gap-4 shadow-2xs hover:border-[#C59B27]/50 transition-colors`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5" aria-label={`${review.rating} stars`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`w-4 h-4 ${
                                n <= review.rating
                                  ? 'text-[#C59B27] fill-[#C59B27]'
                                  : 'text-stone-200'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-medium text-stone-500">
                          {new Date(review.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      <p className="text-sm text-stone-700 leading-relaxed">
                        “{review.comment}”
                      </p>
                    </div>

                    <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#06281E] truncate">
                          {review.authorName}
                        </div>
                        <div className="text-[11px] text-stone-500 flex items-center gap-1 truncate">
                          {review.area && (
                            <>
                              <MapPin className="w-3 h-3 shrink-0 text-stone-400" />
                              <span className="truncate">{review.area}</span>
                              <span>·</span>
                            </>
                          )}
                          <span className="truncate">{review.orderType}</span>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {slideReviews.length > 1 && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5" role="tablist" aria-label="Review slides">
                  {slideReviews.map((review, idx) => (
                    <button
                      key={review.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeSlide}
                      aria-label={`Show review ${idx + 1} by ${review.authorName}`}
                      onClick={() => scrollToSlide(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === activeSlide
                          ? 'w-6 bg-[#06281E]'
                          : 'w-2 bg-stone-300 hover:bg-stone-400'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-stone-500 hidden sm:inline">
                    {activeSlide + 1} / {slideReviews.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => scrollToSlide(activeSlide - 1)}
                    disabled={activeSlide === 0}
                    aria-label="Previous review"
                    className="w-9 h-9 rounded-full border border-stone-300 bg-white hover:bg-[#06281E] hover:text-[#F5E1B5] hover:border-[#06281E] disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center text-[#06281E] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSlide(activeSlide + 1)}
                    disabled={activeSlide >= slideReviews.length - 1}
                    aria-label="Next review"
                    className="w-9 h-9 rounded-full border border-stone-300 bg-white hover:bg-[#06281E] hover:text-[#F5E1B5] hover:border-[#06281E] disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center text-[#06281E] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
