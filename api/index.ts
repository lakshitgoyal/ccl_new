import express from 'express';
import nodemailer from 'nodemailer';
import path from 'path';
import fs from 'fs';
import os from 'os';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const app = express();

app.use(express.json({ limit: '10mb' }));

// Lightweight runtime persistence for sequential Registration IDs (CCL-26-0001...)
const STORE_PATH = path.join(os.tmpdir(), 'ccl-registrations-store.json');

interface StoredRegistration {
  registrationNumber: string;
  name: string;
  age: number | string;
  phone: string;
  email: string;
  speciality: string;
  ballType: string;
  state: string;
  city: string;
  feeAmount: number;
  paymentStatus: 'pending' | 'completed';
  paymentId?: string;
  orderId?: string;
  createdAt: string;
  paidAt?: string;
}

interface StoreData {
  lastSequence: number;
  registrations: Record<string, StoredRegistration>;
}

function readStore(): StoreData {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        lastSequence: typeof parsed.lastSequence === 'number' ? parsed.lastSequence : 0,
        registrations: parsed.registrations && typeof parsed.registrations === 'object' ? parsed.registrations : {},
      };
    }
  } catch {
    // ignore corrupted cache
  }
  return { lastSequence: 0, registrations: {} };
}

function writeStore(data: StoreData): void {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // ignore disk errors
  }
}

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = parseInt((process.env.SMTP_PORT || '587').trim(), 10);
  const user = (process.env.SMTP_USER || 'registration@khelbharatofficial.com').trim();
  const rawPass = (process.env.SMTP_PASS || '').trim();
  const pass = host.includes('gmail.com') ? rawPass.replace(/\s+/g, '') : rawPass;
  const from = (process.env.SMTP_FROM || user).trim();
  const ownerEmail = (process.env.OWNER_NOTIFICATION_EMAIL || 'registration@khelbharatofficial.com').trim();
  return { host, port, user, pass, from, ownerEmail };
}

function createTransporter() {
  const cfg = getSmtpConfig();
  if (!cfg.pass) {
    return { transporter: null, cfg };
  }
  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
  return { transporter, cfg };
}

export function verifySmtpOnStartup() {
  const { transporter, cfg } = createTransporter();
  if (!transporter) {
    console.warn(`[SMTP SETUP NEEDED] SMTP_PASS is not set for ${cfg.user}. Add SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in Secrets/Environment Variables.`);
    return;
  }
  transporter.verify((error) => {
    if (error) {
      console.warn('[SMTP WARNING] Transporter verification:', error.message);
    } else {
      console.log(`[SMTP READY] Transporter connected to ${cfg.host}:${cfg.port} for ${cfg.user}`);
    }
  });
}

/**
 * Health check & SMTP status
 */
app.get('/api/smtp-status', async (_req, res) => {
  const { transporter, cfg } = createTransporter();
  if (!transporter) {
    return res.status(503).json({
      status: 'unconfigured',
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      from: cfg.from,
      ownerEmail: cfg.ownerEmail,
      verified: false,
      message: `SMTP_PASS environment variable is not configured for ${cfg.user}.`,
    });
  }
  try {
    await transporter.verify();
    return res.json({
      status: 'connected',
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      from: cfg.from,
      ownerEmail: cfg.ownerEmail,
      verified: true,
    });
  } catch (err: any) {
    return res.status(500).json({
      status: 'error',
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      from: cfg.from,
      message: err.message,
      verified: false,
    });
  }
});

/**
 * Real email dispatch API endpoint
 */
app.post('/api/send-email', async (req, res) => {
  try {
    const { to, subject, html, text, replyTo, isOwnerNotification } = req.body;

    if (!to || !subject || (!html && !text)) {
      return res.status(400).json({ success: false, error: 'Missing required fields (to, subject, html/text)' });
    }

    const { transporter, cfg } = createTransporter();
    if (!transporter) {
      return res.status(503).json({
        success: false,
        error: `SMTP password not configured for ${cfg.user}. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS.`,
      });
    }

    const recipient = isOwnerNotification ? cfg.ownerEmail : to;
    const uniqueRef = `ccl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const mailOptions = {
      from: `"Champion Cricket League" <${cfg.from}>`,
      to: recipient,
      replyTo: replyTo || 'support@khelbharatofficial.com',
      subject,
      text: text || '',
      html: html || undefined,
      messageId: `<${uniqueRef}@khelbharatofficial.com>`,
      headers: {
        'X-Entity-Ref-ID': uniqueRef,
      },
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL SENT] MessageId: ${info.messageId} from ${cfg.from} to ${recipient} (Subject: ${subject})`);

    return res.json({
      success: true,
      messageId: info.messageId,
      accepted: info.accepted,
    });
  } catch (err: any) {
    console.error('[EMAIL DISPATCH ERROR]', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to dispatch email via SMTP',
    });
  }
});

// ============================================================================
// Razorpay Server-Side API Configuration (Orders API + Signature Verification)
// ============================================================================
const SERVER_FEE_STRUCTURE = {
  Leather: {
    Batsman: 1199,
    Bowler: 1199,
    'All Rounder': 1499,
    Wicketkeeper: 1499,
  },
  Tennis: {
    Batsman: 799,
    Bowler: 799,
    'All Rounder': 1199,
    Wicketkeeper: 1199,
  },
} as const;

function calculateServerFeeInr(ballType?: string, speciality?: string): number {
  const normBall = ballType === 'Tennis' ? 'Tennis' : 'Leather';
  const table = SERVER_FEE_STRUCTURE[normBall];
  if (speciality === 'Bowler') return table.Bowler;
  if (speciality === 'All Rounder') return table['All Rounder'];
  if (speciality === 'Wicketkeeper') return table.Wicketkeeper;
  return table.Batsman;
}

function getRazorpayConfig() {
  const keyId = (process.env.RAZORPAY_KEY_ID || 'rzp_live_Rjr4iKbNEyNeiv').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || 'GivNsJvgM1WbWLRvPRPY01TO').trim();
  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
  return { keyId, keySecret, authHeader };
}

/**
 * Razorpay API Health Check (verifies server-side credentials against Razorpay Orders API)
 */
app.get('/api/razorpay-status', async (_req, res) => {
  try {
    const { keyId, authHeader } = getRazorpayConfig();
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders?count=1', {
      method: 'GET',
      headers: {
        Authorization: authHeader,
      },
    });
    const rzpData: any = await rzpRes.json().catch(() => ({}));
    if (!rzpRes.ok) {
      return res.status(rzpRes.status || 502).json({
        status: 'error',
        mode: keyId.startsWith('rzp_live_') ? 'live' : 'test',
        keyId,
        apiReachable: false,
        error: rzpData?.error?.description || 'Failed to authenticate with Razorpay API',
      });
    }
    return res.json({
      status: 'connected',
      mode: keyId.startsWith('rzp_live_') ? 'live' : 'test',
      keyId,
      apiReachable: true,
      ordersEndpoint: 'https://api.razorpay.com/v1/orders',
    });
  } catch (err: any) {
    return res.status(500).json({
      status: 'error',
      apiReachable: false,
      error: err?.message || 'Unable to reach Razorpay API',
    });
  }
});

/**
 * Razorpay Server-Side Orders API: POST /api/create-order
 * Creates an official Razorpay order via https://api.razorpay.com/v1/orders with payment_capture=1
 */
const handleCreateRazorpayOrder = async (req: express.Request, res: express.Response) => {
  try {
    const {
      ballType = 'Leather',
      speciality = 'Batsman',
      registrationNumber,
      name,
      email,
      phone,
      city,
      state,
    } = req.body || {};

    const { keyId, authHeader } = getRazorpayConfig();
    const feeInr = calculateServerFeeInr(ballType, speciality);
    const amountPaise = feeInr * 100;

    // Razorpay requires receipt length <= 40 characters
    const rawReceipt = registrationNumber
      ? String(registrationNumber).trim()
      : `ccl_${Date.now()}`;
    const receipt = rawReceipt.slice(0, 40);

    const notes: Record<string, string> = {
      registrationNumber: String(registrationNumber || receipt).slice(0, 250),
      candidateName: String(name || '').slice(0, 250),
      candidateEmail: String(email || '').slice(0, 250),
      candidatePhone: String(phone || '').slice(0, 250),
      ballType: String(ballType || 'Leather').slice(0, 50),
      speciality: String(speciality || 'Batsman').slice(0, 50),
      trialLocation: `${city || ''}${city && state ? ', ' : ''}${state || ''}`.slice(0, 250),
    };

    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        payment_capture: 1,
        notes,
      }),
    });

    const rzpOrder: any = await rzpRes.json().catch(() => ({}));

    if (!rzpRes.ok || !rzpOrder?.id) {
      console.error('[RAZORPAY CREATE ORDER ERROR]', rzpRes.status, rzpOrder);
      return res.status(rzpRes.status || 502).json({
        success: false,
        error: rzpOrder?.error?.description || 'Failed to create Razorpay order on server',
        code: rzpOrder?.error?.code,
      });
    }

    console.log(`[RAZORPAY ORDER CREATED] OrderId: ${rzpOrder.id} | Receipt: ${receipt} | Amount: ₹${feeInr}`);

    return res.json({
      success: true,
      keyId,
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency || 'INR',
      receipt: rzpOrder.receipt || receipt,
    });
  } catch (err: any) {
    console.error('[RAZORPAY CREATE ORDER EXCEPTION]', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Unexpected error creating Razorpay order',
    });
  }
};

app.post('/api/create-order', handleCreateRazorpayOrder);
app.post('/api/razorpay/create-order', handleCreateRazorpayOrder);

/**
 * Razorpay Server-Side Payment Signature Verification endpoint (HMAC-SHA256)
 */
app.post('/api/verify-payment', (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    const { keySecret } = getRazorpayConfig();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        verified: false,
        message: 'Missing payment signature verification parameters (razorpay_order_id, razorpay_payment_id, razorpay_signature)',
      });
    }

    const payload = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(payload)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf8');
    const providedBuf = Buffer.from(String(razorpay_signature), 'utf8');
    const isAuthentic =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (isAuthentic) {
      console.log(`[RAZORPAY VERIFIED] OrderId: ${razorpay_order_id} | PaymentId: ${razorpay_payment_id}`);
      return res.json({
        success: true,
        verified: true,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
      });
    } else {
      console.warn(`[RAZORPAY SIGNATURE MISMATCH] OrderId: ${razorpay_order_id} | PaymentId: ${razorpay_payment_id}`);
      return res.status(400).json({
        success: false,
        verified: false,
        message: 'Payment signature mismatch',
      });
    }
  } catch (err: any) {
    return res.status(500).json({ success: false, verified: false, error: err.message });
  }
});

/**
 * Initialize a registration with sequential Registration Number (CCL-26-0001, CCL-26-0002, ...)
 */
app.post('/api/registrations/init', (req, res) => {
  try {
    const { name, age, phone, email, speciality, ballType, state, city, feeAmount } = req.body || {};
    const store = readStore();
    const nextSeq = store.lastSequence + 1;
    const registrationNumber = `CCL-26-${String(nextSeq).padStart(4, '0')}`;

    const record: StoredRegistration = {
      registrationNumber,
      name: String(name || ''),
      age: age ?? '',
      phone: String(phone || ''),
      email: String(email || ''),
      speciality: String(speciality || 'Batsman'),
      ballType: String(ballType || 'Leather'),
      state: String(state || ''),
      city: String(city || ''),
      feeAmount: Number(feeAmount) || 0,
      paymentStatus: 'pending',
      createdAt: new Date().toISOString(),
    };

    store.lastSequence = nextSeq;
    store.registrations[registrationNumber] = record;
    writeStore(store);

    return res.json({ success: true, registrationNumber, record });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Fetch registration details by Registration Number (used when player resumes payment from email button)
 */
app.get('/api/registrations/:regId', (req, res) => {
  try {
    const { regId } = req.params;
    const store = readStore();
    const record = store.registrations[regId];
    if (!record) {
      return res.status(404).json({ success: false, error: 'Registration not found' });
    }
    return res.json({ success: true, record });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Mark a registration as paid/completed
 */
app.post('/api/registrations/complete', (req, res) => {
  try {
    const { registrationNumber, paymentId, orderId, feeAmount, name, age, phone, email, speciality, ballType, state, city } = req.body || {};
    if (!registrationNumber) {
      return res.status(400).json({ success: false, error: 'Missing registrationNumber' });
    }
    const store = readStore();
    const existing = store.registrations[registrationNumber];
    const updated: StoredRegistration = {
      registrationNumber,
      name: String(name || existing?.name || ''),
      age: age ?? existing?.age ?? '',
      phone: String(phone || existing?.phone || ''),
      email: String(email || existing?.email || ''),
      speciality: String(speciality || existing?.speciality || 'Batsman'),
      ballType: String(ballType || existing?.ballType || 'Leather'),
      state: String(state || existing?.state || ''),
      city: String(city || existing?.city || ''),
      feeAmount: Number(feeAmount || existing?.feeAmount || 0),
      paymentStatus: 'completed',
      paymentId: String(paymentId || ''),
      orderId: String(orderId || ''),
      createdAt: existing?.createdAt || new Date().toISOString(),
      paidAt: new Date().toISOString(),
    };
    store.registrations[registrationNumber] = updated;
    writeStore(store);
    return res.json({ success: true, record: updated });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default app;
