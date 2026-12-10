/**
 * Razorpay Payment Gateway Service
 * Official full-stack Razorpay integration:
 * 1. Creates server-side order via POST /api/create-order (Razorpay Orders API)
 * 2. Launches Razorpay Standard Checkout with real server-generated order_id
 * 3. Verifies payment signature via POST /api/verify-payment (HMAC-SHA256)
 */

declare global {
  interface Window {
    Razorpay?: any;
  }
}

import { getActiveRazorpayConfig } from '../config/razorpayConfig';
import { calculateRegistrationFee } from '../data/cclData';
import { BallType, PlayerSpeciality } from '../types';

export const DEFAULT_RAZORPAY_KEY_STORAGE = 'ccl_razorpay_key_id';
export const DEFAULT_RAZORPAY_AMOUNT_STORAGE = 'ccl_razorpay_amount_paise';

export const getStoredRazorpayKey = (): string => {
  try {
    const envKey = (import.meta as any).env?.VITE_RAZORPAY_KEY_ID;
    if (envKey && typeof envKey === 'string' && envKey.trim().length > 0) {
      return envKey.trim();
    }
    const configKey = getActiveRazorpayConfig().keyId;
    if (configKey && !configKey.includes('PLACEHOLDER') && configKey.trim().length > 0) {
      return configKey.trim();
    }
    const localKey = localStorage.getItem(DEFAULT_RAZORPAY_KEY_STORAGE);
    if (localKey && localKey.trim().length > 0) {
      return localKey.trim();
    }
  } catch {
    // Ignore
  }
  return '';
};

export const saveStoredRazorpayKey = (key: string): void => {
  try {
    if (key && key.trim().length > 0) {
      localStorage.setItem(DEFAULT_RAZORPAY_KEY_STORAGE, key.trim());
    } else {
      localStorage.removeItem(DEFAULT_RAZORPAY_KEY_STORAGE);
    }
  } catch {
    // Ignore
  }
};

export const getTrialAmountPaise = (
  ballType: BallType = 'Leather',
  speciality: PlayerSpeciality | string = 'Batsman'
): number => {
  const feeInr = calculateRegistrationFee(ballType, speciality);
  return feeInr * 100;
};

export const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export interface LaunchRazorpayParams {
  keyId: string;
  registrationNumber?: string;
  name: string;
  email: string;
  phone: string;
  ballType: string;
  speciality: string;
  city: string;
  state: string;
  onSuccess: (paymentId: string, orderId: string) => void;
  onDismiss?: () => void;
  onError?: (error: any) => void;
}

export const launchRazorpayCheckout = async (params: LaunchRazorpayParams): Promise<boolean> => {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    if (params.onError) {
      params.onError(new Error('Razorpay Checkout SDK failed to load. Please check your internet connection.'));
    }
    return false;
  }

  // Step 1: Create an official Razorpay Order on the backend via Orders API
  let orderData: {
    success?: boolean;
    keyId?: string;
    orderId?: string;
    amount?: number;
    currency?: string;
    error?: string;
  };

  try {
    const orderRes = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ballType: params.ballType === 'Tennis' ? 'Tennis' : 'Leather',
        speciality: params.speciality,
        registrationNumber: params.registrationNumber,
        name: params.name,
        email: params.email,
        phone: params.phone,
        city: params.city,
        state: params.state
      })
    });

    orderData = await orderRes.json().catch(() => ({}));

    if (!orderRes.ok || !orderData?.success || !orderData?.orderId) {
      throw new Error(orderData?.error || 'Could not initialize payment order with Razorpay. Please try again.');
    }
  } catch (err: any) {
    if (params.onError) {
      params.onError(err instanceof Error ? err : new Error('Failed to create Razorpay order.'));
    }
    return false;
  }

  const resolvedKeyId = orderData.keyId || params.keyId || getStoredRazorpayKey();
  const resolvedAmount = orderData.amount || getTrialAmountPaise(
    params.ballType === 'Tennis' ? 'Tennis' : 'Leather',
    params.speciality
  );

  // Step 2: Open Razorpay Checkout bound to the server-generated order_id
  const options = {
    key: resolvedKeyId,
    amount: resolvedAmount,
    currency: orderData.currency || 'INR',
    order_id: orderData.orderId,
    name: 'Champion Cricket League',
    description: `Season 2 Trials - ${params.ballType} Ball (${params.speciality})`,
    image: '/assets/images/logo.jpg',
    prefill: {
      name: params.name,
      email: params.email,
      contact: params.phone
    },
    notes: {
      registrationNumber: params.registrationNumber || '',
      candidateName: params.name,
      ballType: params.ballType,
      speciality: params.speciality,
      trialLocation: `${params.city}, ${params.state}`,
      companyRecipient: 'registration@khelbharatofficial.com'
    },
    theme: {
      color: '#1B3E8E'
    },
    // Step 3: Verify Razorpay HMAC-SHA256 signature on backend before confirming registration
    handler: async function (response: {
      razorpay_payment_id: string;
      razorpay_order_id: string;
      razorpay_signature: string;
    }) {
      try {
        const verifyRes = await fetch('/api/verify-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature
          })
        });

        const verifyData = await verifyRes.json().catch(() => ({}));

        if (!verifyRes.ok || !verifyData?.verified) {
          throw new Error(
            verifyData?.message ||
              'Payment could not be verified on server. If money was deducted, contact support@khelbharatofficial.com with your Payment ID.'
          );
        }

        params.onSuccess(response.razorpay_payment_id, response.razorpay_order_id);
      } catch (err: any) {
        if (params.onError) {
          params.onError(err instanceof Error ? err : new Error('Payment verification failed.'));
        }
      }
    },
    modal: {
      ondismiss: function () {
        if (params.onDismiss) {
          params.onDismiss();
        }
      }
    }
  };

  try {
    const rzpInstance = new window.Razorpay(options);
    rzpInstance.on('payment.failed', function (resp: any) {
      if (params.onError) {
        params.onError(resp?.error || new Error('Razorpay payment failed or was declined.'));
      }
    });
    rzpInstance.open();
    return true;
  } catch (err) {
    if (params.onError) {
      params.onError(err);
    }
    return false;
  }
};
