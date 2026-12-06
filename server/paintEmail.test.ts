import { afterEach, describe, expect, it, vi } from 'vitest';
import nodemailer from 'nodemailer';
import MailComposer from 'nodemailer/lib/mail-composer';
import { createServer } from 'node:http';
import { gmailSettings, paintEmailMiddleware, preparePaintEmail, sendPaintEmail } from './paintEmail';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8WQAAAAASUVORK5CYII=', 'base64');
const image = `data:image/png;base64,${png.toString('base64')}`;
const payload = () => ({
  recipient: 'recipient@example.com', target: { color: '#73a083', brand: 'Behr', frame: 'Lower mat' },
  chip: image, preview: image, artwork: image,
});
const settings = { GMAIL_SENDER: 'sender@example.com', GMAIL_APP_PASSWORD: 'abcdefghijklmnop' };
function mockGmail() {
  const transport = nodemailer.createTransport({ host: '127.0.0.1', port: 1 });
  const send = vi.spyOn(transport, 'sendMail').mockImplementation(async () => ({
    envelope: { from: settings.GMAIL_SENDER, to: ['recipient@example.com'] },
    messageId: 'test-message', accepted: ['recipient@example.com'], rejected: [], pending: [], response: '250 OK',
  }));
  const create = vi.spyOn(nodemailer, 'createTransport').mockReturnValue(transport);
  return { send, create };
}
afterEach(() => vi.restoreAllMocks());
describe('Paint email attachments and Gmail delivery', () => {
  it('attaches all three images unchanged, identifies the exact color, and escapes frame labels in HTML', async () => {
    const message = preparePaintEmail({ ...payload(), target: { ...payload().target, frame: '<b>Lower mat</b>' } }, settings.GMAIL_SENDER);
    expect(message.to.address).toBe('recipient@example.com');
    expect(message.attachments).toEqual([
      { filename: 'paint-chip-73a083.png', content: png, contentType: 'image/png' },
      { filename: 'assembled-frame.png', content: png, contentType: 'image/png' },
      { filename: 'original-artwork.png', content: png, contentType: 'image/png' },
    ]);
    expect(message.text).toContain('sRGB (115, 160, 131)');
    expect(message.text).toContain('not a tint formula');
    expect(message.html).toContain('&lt;b&gt;Lower mat&lt;/b&gt;');
    expect(message.html).not.toContain('<b>Lower mat</b>');
    const mime = (await new MailComposer(message).compile().build()).toString('utf8');
    expect(mime.match(/Content-Disposition: attachment/g)).toHaveLength(3);
    expect(mime).toMatch(/filename="?paint-chip-73a083\.png/);
    expect(mime).toMatch(/filename="?assembled-frame\.png/);
    expect(mime).toMatch(/filename="?original-artwork\.png/);
    expect(mime.replace(/\s/g, '').split(png.toString('base64'))).toHaveLength(4);
    expect(() => preparePaintEmail({ ...payload(), recipient: 'a@example.com,b@example.com' }, settings.GMAIL_SENDER)).toThrow('single recipient');
    expect(() => preparePaintEmail({ ...payload(), artwork: 'https://example.com/art.png' }, settings.GMAIL_SENDER)).toThrow('embedded');
    expect(() => preparePaintEmail({ ...payload(), chip: 'data:image/png;base64,AQID' }, settings.GMAIL_SENDER)).toThrow('image header');
    expect(() => preparePaintEmail({ ...payload(), preview: null }, settings.GMAIL_SENDER)).toThrow('missing');
  });
  it('enforces the actual 24 MB combined attachment threshold without silently dropping an image', () => {
    const sizedImage = (bytes: number) => {
      const content = Buffer.alloc(bytes);
      png.copy(content);
      return `data:image/png;base64,${content.toString('base64')}`;
    };
    const artwork = sizedImage(20 * 1024 ** 2);
    const belowLimit = preparePaintEmail({ ...payload(), artwork, preview: sizedImage(4 * 1024 ** 2 - png.length) }, settings.GMAIL_SENDER);
    expect(belowLimit.attachments).toHaveLength(3);
    expect(() => preparePaintEmail({ ...payload(), artwork, preview: sizedImage(4 * 1024 ** 2) }, settings.GMAIL_SENDER)).toThrow('exceed 24 MB');
  });
  it('requires private Gmail configuration and reports acceptance only for the requested recipient', async () => {
    expect(() => gmailSettings({})).toThrow('not configured');
    expect(() => gmailSettings({ ...settings, GMAIL_APP_PASSWORD: 'ordinary-password' })).toThrow('16-character');
    const { send, create } = mockGmail();
    expect(await sendPaintEmail(payload(), settings)).toMatchObject({ ok: true, message: expect.stringContaining('accepted') });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ host: 'smtp.gmail.com', port: 465, secure: true }));
    expect(send.mock.calls[0][0].attachments).toHaveLength(3);
    send.mockImplementationOnce(async () => ({
      envelope: { from: settings.GMAIL_SENDER, to: ['other@example.com'] }, messageId: 'wrong',
      accepted: ['other@example.com'], rejected: [], pending: [], response: '250 OK',
    }));
    await expect(sendPaintEmail(payload(), settings)).rejects.toThrow('did not accept');
    send.mockImplementationOnce(async () => {
      throw Object.assign(new Error('Private SMTP diagnostic: abcdefghijklmnop'), { code: 'EAUTH' });
    });
    const error: unknown = await sendPaintEmail(payload(), settings).catch((error: unknown) => error);
    expect(error).toBeInstanceOf(Error);
    expect(String(error)).toContain('rejected authentication');
    expect(String(error)).not.toContain(settings.GMAIL_APP_PASSWORD);
  });
  it('rejects cross-origin/invalid requests and exposes neither configuration passwords nor SMTP diagnostics', async () => {
    const { send } = mockGmail();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let environment: Record<string, string> = {};
    const middleware = paintEmailMiddleware(() => environment);
    const server = createServer((req, res) => middleware(req, res, () => { res.writeHead(404); res.end(); }));
    await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    try {
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('Test server has no TCP port.');
      const base = `http://127.0.0.1:${address.port}`;
      const status = await fetch(`${base}/api/paint-email/status`);
      expect(status.status).toBe(503);
      expect(await status.text()).toContain('not configured');
      const post = (origin: string, contentType: string, body: string) => fetch(`${base}/api/paint-email`, {
        method: 'POST', headers: { Origin: origin, 'Content-Type': contentType }, body,
      });
      expect((await post('https://other.example', 'application/json', JSON.stringify(payload()))).status).toBe(403);
      expect(send).not.toHaveBeenCalled();
      environment = settings;
      const configured = await fetch(`${base}/api/paint-email/status`);
      const text = await configured.text();
      expect(text).toContain(settings.GMAIL_SENDER);
      expect(text).not.toContain(settings.GMAIL_APP_PASSWORD);
      expect((await post(base, 'text/plain', '{}')).status).toBe(415);
      expect((await post(base, 'application/json', '{')).status).toBe(400);
      const sent = await post(base, 'application/json', JSON.stringify(payload()));
      expect(sent.status).toBe(200);
      expect(await sent.json()).toMatchObject({ ok: true });
      expect(send).toHaveBeenCalledTimes(1);
    } finally {
      await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  });
});
