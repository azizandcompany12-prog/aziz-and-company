interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    contact?: string;
    email?: string;
  };
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
  handler: (response: RazorpayHandlerResponse) => void;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

export interface StartRazorpayPaymentInput {
  amountRupees: number;
  receipt: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  preference: 'UPI' | 'Card' | 'NetBanking';
  onStatusChange?: (status: 'creating' | 'opening' | 'verifying') => void;
}

export interface RazorpayPaymentResult {
  ok: boolean;
  cancelled?: boolean;
  notConfigured?: boolean;
  errorMessage?: string;
  orderId?: string;
  paymentId?: string;
  method?: string;
  amountRupees?: number;
}

let razorpayScriptPromise: Promise<boolean> | null = null;

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

export async function startRazorpayPayment(
  input: StartRazorpayPaymentInput
): Promise<RazorpayPaymentResult> {
  input.onStatusChange?.('creating');

  let createPayload: {
    orderId?: string;
    amount?: number;
    currency?: string;
    keyId?: string;
    code?: string;
    error?: string;
  } = {};

  try {
    const res = await fetch('/api/razorpay/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        amountRupees: input.amountRupees,
        receipt: input.receipt,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        preference: input.preference,
      }),
    });

    createPayload = await res.json().catch(() => ({}));
    if (!res.ok || !createPayload.orderId || !createPayload.keyId) {
      return {
        ok: false,
        notConfigured: createPayload.code === 'RAZORPAY_NOT_CONFIGURED' || res.status === 503,
        errorMessage:
          createPayload.error ||
          'Online payment could not be started right now. Please try again or choose Cash on Delivery.',
      };
    }
  } catch {
    return {
      ok: false,
      errorMessage:
        'Could not reach the payment server. Please check your internet or choose Cash on Delivery.',
    };
  }

  input.onStatusChange?.('opening');
  const scriptReady = await loadRazorpayScript();
  if (!scriptReady || !window.Razorpay) {
    return {
      ok: false,
      errorMessage:
        'Could not load Razorpay Checkout. Please disable any blocker or choose Cash on Delivery.',
    };
  }

  return new Promise<RazorpayPaymentResult>((resolve) => {
    let settled = false;
    const finish = (result: RazorpayPaymentResult) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const checkout = new window.Razorpay!({
      key: createPayload.keyId!,
      amount: createPayload.amount ?? Math.round(input.amountRupees * 100),
      currency: createPayload.currency || 'INR',
      name: 'Aziz&co.',
      description: `Order ${input.receipt} · Alinagar, Hyderabad`,
      order_id: createPayload.orderId!,
      prefill: {
        name: input.customerName,
        contact: input.customerPhone,
        email: input.customerEmail || undefined,
      },
      theme: {
        color: '#06281E',
      },
      modal: {
        ondismiss: () => {
          finish({
            ok: false,
            cancelled: true,
            errorMessage: 'Payment was cancelled. Your basket is still saved — retry or choose Cash on Delivery.',
          });
        },
      },
      handler: (response) => {
        void (async () => {
          input.onStatusChange?.('verifying');
          try {
            const verifyRes = await fetch('/api/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(15_000),
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                expectedAmountRupees: input.amountRupees,
              }),
            });
            const verifyData = (await verifyRes.json().catch(() => ({}))) as {
              verified?: boolean;
              orderId?: string;
              paymentId?: string;
              method?: string;
              amountRupees?: number;
              error?: string;
            };
            if (!verifyRes.ok || !verifyData.verified) {
              finish({
                ok: false,
                errorMessage:
                  verifyData.error ||
                  'Payment verification failed. If money was deducted, please call +91 97043 79729.',
              });
              return;
            }
            finish({
              ok: true,
              orderId: verifyData.orderId || response.razorpay_order_id,
              paymentId: verifyData.paymentId || response.razorpay_payment_id,
              method: verifyData.method || input.preference.toLowerCase(),
              amountRupees: verifyData.amountRupees ?? input.amountRupees,
            });
          } catch {
            finish({
              ok: false,
              errorMessage:
                'Network error while confirming payment. If money was deducted, please call +91 97043 79729.',
            });
          }
        })();
      },
    });

    checkout.on('payment.failed', (failure) => {
      finish({
        ok: false,
        errorMessage:
          failure.error?.description ||
          'Payment failed. Please retry or choose Cash on Delivery.',
      });
    });

    checkout.open();
  });
}
