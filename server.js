import express from 'express';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '16kb' }));

// Простое ограничение частоты запросов с одного IP (защита от спама)
const rateLimitWindowMs = 15 * 60 * 1000;
const rateLimitMax = 10;
const requestLog = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const timestamps = (requestLog.get(ip) || []).filter((ts) => now - ts < rateLimitWindowMs);
  if (timestamps.length >= rateLimitMax) {
    requestLog.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  requestLog.set(ip, timestamps);
  return false;
}

function cleanText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

function cleanMultiline(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

const allowedChannels = new Set(['phone', 'email']);

app.post('/api/contact', async (req, res) => {
  const clientIp = req.ip || 'unknown';
  if (isRateLimited(clientIp)) {
    return res.status(429).json({
      ok: false,
      error: 'Слишком много отправок. Пожалуйста, попробуйте через несколько минут или позвоните нам.',
    });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const name = cleanText(body.name, 80);
  const contact = cleanText(body.contact, 120);
  const channel = allowedChannels.has(body.channel) ? body.channel : 'phone';
  const message = cleanMultiline(body.message, 1000);
  const consent = body.consent === true;

  if (name.length < 2) {
    return res.status(400).json({ ok: false, error: 'Укажите, пожалуйста, ваше имя.' });
  }
  if (channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
    return res.status(400).json({ ok: false, error: 'Укажите корректный email для обратной связи.' });
  }
  if (channel === 'phone' && contact.replace(/\D/g, '').length < 6) {
    return res.status(400).json({ ok: false, error: 'Укажите корректный номер телефона для обратной связи.' });
  }
  if (!consent) {
    return res.status(400).json({ ok: false, error: 'Необходимо согласие на обработку персональных данных.' });
  }

  const channelLabels = {
    phone: 'Перезвонить по телефону',
    email: 'Ответить на Email',
  };

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const toEmail = process.env.CONTACT_TO_EMAIL?.trim();

  if (smtpHost && smtpUser && smtpPass && toEmail) {
    try {
      const smtpPort = Number(process.env.SMTP_PORT) || 465;
      const smtpSecure = process.env.SMTP_SECURE !== 'false';
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: { user: smtpUser, pass: smtpPass },
      });

      const textBody = [
        'Новое обращение с сайта стоматологического кабинета',
        '',
        `Имя: ${name}`,
        `Контакт для связи: ${contact}`,
        `Предпочтительный способ ответа: ${channelLabels[channel]}`,
        `Сообщение: ${message || 'Не указано'}`,
      ].join('\n');

      await transporter.sendMail({
        from: smtpUser,
        to: toEmail,
        subject: `Обращение с сайта — ${name}`,
        text: textBody,
      });

      return res.json({ ok: true, mode: 'smtp' });
    } catch (err) {
      console.error('[contact] SMTP delivery failed:', err?.code || 'unknown_error');
      return res.status(502).json({
        ok: false,
        error: 'Не удалось отправить письмо. Пожалуйста, свяжитесь с нами по телефону или в мессенджере.',
      });
    }
  }

  // Режим предпросмотра (до настройки SMTP в переменных окружения)
  console.info('[contact] Inquiry accepted in preview mode (SMTP not configured)');
  return res.json({ ok: true, mode: 'preview' });
});

app.use(express.static(__dirname));

app.use((req, res, next) => {
  if (req.method === 'GET' && req.accepts('html')) {
    return res.sendFile(path.join(__dirname, 'index.html'));
  }
  return next();
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://0.0.0.0:${PORT}`);
});
