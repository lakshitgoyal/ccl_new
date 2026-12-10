/**
 * Razorpay Official Gateway Configuration (Client-Side Public Key ID Only)
 * Champion Cricket League (CCL) - Powered by Khel Bharat
 *
 * NOTE:
 * - Only the public Key ID (rzp_live_... or rzp_test_...) is exposed to the browser.
 * - The Key Secret is kept strictly on the server (api/index.ts) for Razorpay Orders API
 *   creation (/api/create-order) and HMAC-SHA256 signature verification (/api/verify-payment).
 */

export interface RazorpayCredentialSet {
  keyId: string;
  description: string;
}

export const RAZORPAY_PRODUCTION_CONFIG: RazorpayCredentialSet = {
  keyId: 'rzp_live_Rjr4iKbNEyNeiv',
  description: 'Production / Live Mode (Real Transactions)'
};

export const RAZORPAY_TEST_CONFIG: RazorpayCredentialSet = {
  keyId: 'rzp_test_FvWVeiMWly74xf',
  description: 'Testing / Sandbox Mode (Simulated Transactions)'
};

export const ACTIVE_RAZORPAY_ENVIRONMENT: 'production' | 'testing' = 'production';

export const getActiveRazorpayConfig = (): RazorpayCredentialSet => {
  return ACTIVE_RAZORPAY_ENVIRONMENT === 'production'
    ? RAZORPAY_PRODUCTION_CONFIG
    : RAZORPAY_TEST_CONFIG;
};
