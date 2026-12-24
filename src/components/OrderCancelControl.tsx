import React, { useEffect, useState } from 'react';
import { Clock, XCircle, Loader2 } from 'lucide-react';
import { Order } from '../types';
import { formatCountdown, getCancelRemainingMs, SHOP_INFO } from '../lib/deliveryZone';

interface OrderCancelControlProps {
  order: Order;
  onCancelOrder: (order: Order) => Promise<{ ok: boolean; errorMessage?: string }>;
  compact?: boolean;
}

export const OrderCancelControl: React.FC<OrderCancelControlProps> = React.memo(({
  order,
  onCancelOrder,
  compact = false,
}) => {
  const [remainingMs, setRemainingMs] = useState<number>(() => getCancelRemainingMs(order));
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setRemainingMs(getCancelRemainingMs(order));
    setConfirming(false);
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
        {order.cancelledAt && (
          <p className="text-[11px] text-rose-700 mt-1">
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

  const handleConfirmCancel = async () => {
    setCancelling(true);
    setErrorMsg(null);
    const res = await onCancelOrder(order);
    setCancelling(false);
    if (!res.ok) {
      setErrorMsg(res.errorMessage || 'Could not cancel order right now.');
      setConfirming(false);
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
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-stone-700 mr-1">
            Are you sure?
          </span>
          <button
            type="button"
            disabled={cancelling}
            onClick={handleConfirmCancel}
            className="px-3.5 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {cancelling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{cancelling ? 'Cancelling...' : 'Yes, Cancel Order'}</span>
          </button>
          <button
            type="button"
            disabled={cancelling}
            onClick={() => setConfirming(false)}
            className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            Keep Order
          </button>
        </div>
      )}
    </div>
  );
});
