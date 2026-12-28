import React, { useEffect, useState } from 'react';
import { Clock, XCircle, Loader2 } from 'lucide-react';
import { Order } from '../types';
import { formatCountdown, getCancelRemainingMs, SHOP_INFO } from '../lib/deliveryZone';
import { CANCELLATION_REASONS } from '../data/starterReviews';

interface OrderCancelControlProps {
  order: Order;
  onCancelOrder: (order: Order, reason?: string) => Promise<{ ok: boolean; errorMessage?: string }>;
  compact?: boolean;
}

export const OrderCancelControl: React.FC<OrderCancelControlProps> = React.memo(({
  order,
  onCancelOrder,
  compact = false,
}) => {
  const [remainingMs, setRemainingMs] = useState<number>(() => getCancelRemainingMs(order));
  const [confirming, setConfirming] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string>('');
  const [customReason, setCustomReason] = useState<string>('');
  const [cancelling, setCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setRemainingMs(getCancelRemainingMs(order));
    setConfirming(false);
    setSelectedReason('');
    setCustomReason('');
    setErrorMsg(null);
  }, [order.id, order.status, order.createdAt]);

  useEffect(() => {
    if (order.status !== 'Confirmed') return;
    if (getCancelRemainingMs(order) <= 0) return;

    const interval = window.setInterval(() => {
      if (document.hidden) return;
      const next = getCancelRemainingMs(order);
      setRemainingMs(next);
      if (next <= 0) {
        setConfirming(false);
        window.clearInterval(interval);
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [order.id, order.status, order.createdAt]);

  if (order.status === 'Cancelled') {
    return (
      <div className={`rounded-xl border border-rose-200 bg-rose-50 text-rose-900 ${compact ? 'p-3 text-xs' : 'p-3.5 text-xs'}`}>
        <div className="flex items-center gap-2 font-bold">
          <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>
            Order Cancelled
            {order.cancelledBy === 'customer' ? ' by you' : order.cancelledBy === 'owner' ? ' by store' : ''}
          </span>
        </div>
        {order.cancellationReason && (
          <p className="text-[11px] text-rose-800 mt-1">
            <span className="font-semibold">Reason:</span> {order.cancellationReason}
          </p>
        )}
        {order.cancelledAt && (
          <p className="text-[11px] text-rose-700 mt-0.5">
            Cancelled on {new Date(order.cancelledAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
        )}
      </div>
    );
  }

  if (order.status !== 'Confirmed') {
    return (
      <div className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-[11px] text-stone-600">
        Packing has already started, so online cancellation is closed. Call{' '}
        <a href={`tel:${SHOP_INFO.phones[0].replace(/\s+/g, '')}`} className="font-mono font-semibold text-emerald-900 hover:underline">
          {SHOP_INFO.phones[0]}
        </a>{' '}
        if you need help.
      </div>
    );
  }

  if (remainingMs <= 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-[11px] text-stone-600">
        15-minute cancellation window has ended. Call{' '}
        <a href={`tel:${SHOP_INFO.phones[0].replace(/\s+/g, '')}`} className="font-mono font-semibold text-emerald-900 hover:underline">
          {SHOP_INFO.phones[0]}
        </a>{' '}
        for urgent changes.
      </div>
    );
  }

  const finalReason =
    selectedReason === 'Other'
      ? customReason.trim() || 'Other'
      : selectedReason;

  const handleConfirmCancel = async () => {
    if (!selectedReason) {
      setErrorMsg('Please select a quick reason for cancelling this order.');
      return;
    }
    if (selectedReason === 'Other' && customReason.trim().length < 3) {
      setErrorMsg('Please write a short reason (at least 3 letters).');
      return;
    }
    setCancelling(true);
    setErrorMsg(null);
    const res = await onCancelOrder(order, finalReason.slice(0, 240));
    setCancelling(false);
    if (!res.ok) {
      setErrorMsg(res.errorMessage || 'Could not cancel order right now.');
    } else {
      setConfirming(false);
    }
  };

  return (
    <div className={`rounded-xl border border-amber-200 bg-amber-50/70 space-y-2.5 ${compact ? 'p-3 text-left' : 'p-3.5'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 text-amber-950 font-semibold">
          <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>Changed your mind? Cancel within 15 min</span>
        </div>
        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-white border border-amber-300 text-amber-900 tabular-nums">
          {formatCountdown(remainingMs)} left
        </span>
      </div>

      {errorMsg && (
        <p className="text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 font-medium">
          {errorMsg}
        </p>
      )}

      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="px-3.5 py-1.5 rounded-lg border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold transition-colors cursor-pointer"
        >
          Cancel Order
        </button>
      ) : (
        <div className="space-y-2.5 pt-1 border-t border-amber-200/80">
          <p className="text-[11px] font-bold text-stone-800">
            Why are you cancelling this order?
          </p>
          <div className="flex flex-wrap gap-1.5">
            {CANCELLATION_REASONS.map((reason) => {
              const active = selectedReason === reason;
              return (
                <button
                  key={reason}
                  type="button"
                  onClick={() => {
                    setSelectedReason(reason);
                    setErrorMsg(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-rose-700 text-white border-rose-700'
                      : 'bg-white text-stone-700 border-stone-300 hover:border-rose-400 hover:text-rose-800'
                  }`}
                >
                  {reason}
                </button>
              );
            })}
          </div>

          {selectedReason === 'Other' && (
            <input
              type="text"
              value={customReason}
              maxLength={200}
              onChange={(e) => {
                setCustomReason(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Write your short reason..."
              className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-rose-600"
            />
          )}

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              disabled={cancelling}
              onClick={handleConfirmCancel}
              className="px-3.5 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {cancelling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{cancelling ? 'Cancelling...' : 'Confirm Cancel'}</span>
            </button>
            <button
              type="button"
              disabled={cancelling}
              onClick={() => {
                setConfirming(false);
                setErrorMsg(null);
              }}
              className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              Keep Order
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
