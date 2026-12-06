import nodemailer from 'nodemailer';
import type { SendMailOptions } from 'nodemailer';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect } from 'vite';
import { parsePaintTarget, paintTargetText } from '../src/paintChip.ts';

const MB = 1024 * 1024;
class EmailError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
function emailAddress(value: unknown): string {
  if (typeof value !== 'string' || value.length > 254
    || !/^[^\s@<>,;:"\\]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value.trim())) {
    throw new EmailError(400, 'Enter a valid single recipient email address.');
  }
  return value.trim();
}
export function gmailSettings(environment: Record<string, string>) {
  const sender = environment.GMAIL_SENDER?.trim();
  const password = environment.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
  if (!sender || !password) {
    throw new EmailError(503, 'Gmail is not configured. Copy .env.local.example to .env.local and enter your sender and Gmail app password locally.');
  }
  try { emailAddress(sender); } catch {
    throw new EmailError(503, 'GMAIL_SENDER in .env.local must be a valid email address.');
  }
  if (!/^[a-zA-Z0-9]{16}$/.test(password)) {
    throw new EmailError(503, 'GMAIL_APP_PASSWORD must be a 16-character Gmail app password, not your normal Google password.');
  }
  return { sender, password };
}
function imageAttachment(value: unknown, label: string, limit: number, pngOnly: boolean) {
  if (typeof value !== 'string') throw new EmailError(400, `${label} is missing.`);
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || (pngOnly && match[1] !== 'image/png') || match[2].length % 4 !== 0) {
    throw new EmailError(400, `${label} must be an embedded ${pngOnly ? 'PNG' : 'PNG, JPEG or WebP'} image.`);
  }
  if (match[2].length > Math.ceil(limit / 3) * 4) throw new EmailError(413, `${label} exceeds ${limit / MB} MB.`);
  const content = Buffer.from(match[2], 'base64'), contentType = match[1];
  if (content.length > limit) throw new EmailError(413, `${label} exceeds ${limit / MB} MB.`);
  if (content.toString('base64') !== match[2]) throw new EmailError(400, `${label} has invalid base64 data.`);
  let valid: boolean;
  if (contentType === 'image/png') {
    valid = content.length >= 24 && content.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      && content.toString('ascii', 12, 16) === 'IHDR';
    if (valid) {
      const width = content.readUInt32BE(16), height = content.readUInt32BE(20);
      valid = width > 0 && height > 0 && width * height <= (pngOnly ? 1600 ** 2 : 40_000_000);
      if (pngOnly && (width > 1600 || height > 1600)) valid = false;
    }
  } else if (contentType === 'image/jpeg') {
    valid = content.length >= 3 && content[0] === 255 && content[1] === 216 && content[2] === 255;
  } else {
    valid = content.length >= 12 && content.toString('ascii', 0, 4) === 'RIFF'
      && content.toString('ascii', 8, 12) === 'WEBP';
  }
  if (!valid) throw new EmailError(400, `${label} has an invalid image header or dimensions.`);
  return { content, contentType };
}
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]!);
export function preparePaintEmail(value: unknown, sender: string): SendMailOptions & { to: { address: string; name: string } } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)
    || !('recipient' in value) || !('target' in value) || !('chip' in value)
    || !('preview' in value) || !('artwork' in value)) {
    throw new EmailError(400, 'Email requires a recipient, paint target, paint chip, assembled preview and original artwork.');
  }
  const recipient = emailAddress(value.recipient);
  let target;
  try { target = parsePaintTarget(value.target); } catch (error) {
    throw new EmailError(400, error instanceof Error ? error.message : 'Invalid paint target.');
  }
  const chip = imageAttachment(value.chip, 'Paint chip', MB, true);
  const preview = imageAttachment(value.preview, 'Assembled preview', 8 * MB, true);
  const artwork = imageAttachment(value.artwork, 'Original artwork', 20 * MB, false);
  if (chip.content.length + preview.content.length + artwork.content.length > 24 * MB) {
    throw new EmailError(413, 'Email attachments exceed 24 MB. Load a smaller artwork image before emailing.');
  }
  const text = paintTargetText(target)
    + '\n\nAttached: assembled frame preview, original artwork and paint-chip PNG.\n'
    + 'The preview shows the current camera view; its lighting is not used to calculate the paint chip.';
  const extension = artwork.contentType === 'image/jpeg' ? 'jpg' : artwork.contentType === 'image/webp' ? 'webp' : 'png';
  return {
    from: { name: 'Picture Frame Studio', address: sender },
    to: { address: recipient, name: '' },
    subject: `Frame study and paint target ${target.color}`,
    text,
    html: `<h2>Frame study and paint target</h2><table role="presentation" width="600"><tr><td height="160" bgcolor="${target.color}">&nbsp;</td></tr></table>`
      + `<pre style="font:14px Arial;white-space:pre-wrap">${escapeHtml(text)}</pre>`,
    attachments: [
      { filename: `paint-chip-${target.color.slice(1)}.png`, ...chip },
      { filename: 'assembled-frame.png', ...preview },
      { filename: `original-artwork.${extension}`, ...artwork },
    ],
    disableFileAccess: true,
    disableUrlAccess: true,
  };
}
export async function sendPaintEmail(value: unknown, environment: Record<string, string>) {
  const { sender, password } = gmailSettings(environment);
  const message = preparePaintEmail(value, sender);
  const transport = nodemailer.createTransport({
    host: 'smtp.gmail.com', port: 465, secure: true,
    auth: { user: sender, pass: password },
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000,
    tls: { minVersion: 'TLSv1.2' },
  });
  try {
    const info = await transport.sendMail(message);
    const accepted = info.accepted.some(address => address.toLowerCase() === message.to.address.toLowerCase());
    if (info.rejected.length || info.accepted.length !== 1 || !accepted) {
      throw new EmailError(502, 'Gmail did not accept the recipient. No delivery confirmation is available.');
    }
    return { ok: true, message: 'Gmail accepted the email for delivery. Check your inbox and spam folder.' };
  } catch (error) {
    if (error instanceof EmailError) throw error;
    const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
    throw new EmailError(502, code === 'EAUTH'
      ? 'Gmail rejected authentication. Check the sender, app password and account app-password eligibility.'
      : 'Gmail sending failed. Check your connection and email settings before trying again.');
  } finally { transport.close(); }
}
function localRequest(req: IncomingMessage, requireOrigin: boolean) {
  const host = req.headers.host;
  if (!host) throw new EmailError(403, 'Email is available only from the local designer.');
  let url: URL;
  try { url = new URL(`http://${host}`); } catch {
    throw new EmailError(403, 'Email is available only from the local designer.');
  }
  if (!['127.0.0.1', 'localhost'].includes(url.hostname) || url.host !== host
    || (requireOrigin && req.headers.origin !== `http://${host}`)) {
    throw new EmailError(403, 'Email requests must originate from the local designer page.');
  }
}
function readRequest(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0, rejected = false;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      if (rejected) return;
      size += chunk.length;
      if (size > 36 * MB) {
        rejected = true;
        chunks.length = 0;
        reject(new EmailError(413, 'Email request exceeds 36 MB. Use smaller images.'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (rejected) return;
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch {
        reject(new EmailError(400, 'Invalid email request JSON.'));
      }
    });
    req.on('error', () => reject(new EmailError(400, 'Email request was interrupted.')));
    req.on('aborted', () => reject(new EmailError(400, 'Email request was interrupted.')));
  });
}
function respond(res: ServerResponse, status: number, body: object) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}
export function paintEmailMiddleware(environment: () => Record<string, string>): Connect.NextHandleFunction {
  let sending = false;
  return (req, res, next) => {
    const path = req.url?.split('?')[0];
    if (path !== '/api/paint-email' && path !== '/api/paint-email/status') return next();
    void (async () => {
      localRequest(req, path === '/api/paint-email');
      if (path === '/api/paint-email/status') {
        if (req.method !== 'GET') throw new EmailError(405, 'Use GET to check email setup.');
        const { sender } = gmailSettings(environment());
        respond(res, 200, { configured: true, sender });
        return;
      }
      if (req.method !== 'POST') throw new EmailError(405, 'Use POST to email the images.');
      if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) {
        throw new EmailError(415, 'Email requests must use application/json.');
      }
      const value = await readRequest(req);
      if (sending) throw new EmailError(409, 'An email is already being sent. Wait for its result before trying again.');
      sending = true;
      try { respond(res, 200, await sendPaintEmail(value, environment())); }
      finally { sending = false; }
    })().catch((error: unknown) => {
      const problem = error instanceof EmailError ? error : new EmailError(500, 'The local email service failed unexpectedly.');
      if (problem.status >= 500) console.error(`[paint-email] ${problem.message}`);
      if (!res.headersSent && !res.destroyed) respond(res, problem.status, { error: problem.message });
      req.resume();
    });
  };
}
