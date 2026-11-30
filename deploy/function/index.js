import nodemailer from 'nodemailer';

function cleanText(value, maxLen) {
  return typeof value === 'string' ? value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen) : '';
}
function cleanMultiline(value, maxLen) {
  return typeof value === 'string' ? value.trim().slice(0, maxLen) : '';
}
function json(statusCode, body) {
  return { statusCode, isBase64Encoded: false, body: JSON.stringify(body) };
}

export const handler = async function (event) {
  let body = event && (event.body !== undefined ? event.body : event);
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return json(400, { ok: false, error: 'Некорректный запрос.' }); }
  }
  body = body && typeof body === 'object' ? body : {};

  const name = cleanText(body.name, 80);
  const contact = cleanText(body.contact, 120);
  const channel = ['phone', 'email'].includes(body.channel) ? body.channel : 'phone';
  const message = cleanMultiline(body.message, 1000);
  const consent = body.consent === true;

  if (name.length < 2) return json(400, { ok: false, error: 'Укажите, пожалуйста, ваше имя.' });
  if (channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact))
    return json(400, { ok: false, error: 'Укажите корректный email для обратной связи.' });
  if (channel === 'phone' && contact.replace(/\D/g, '').length < 6)
    return json(400, { ok: false, error: 'Укажите корректный номер телефона.' });
  if (!consent) return json(400, { ok: false, error: 'Необходимо согласие на обработку персональных данных.' });

  const record = {
    createdAt: new Date().toISOString(),
    name, contact, channel, message,
    userAgent: (event.headers && (event.headers['user-agent'] || event.headers['User-Agent'])) || '',
  };

  // 1. Всегда сохраняем заявку в приватный бакет — так она не потеряется.
  const bucket = process.env.LEADS_BUCKET;
  const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3');
  const s3 = new S3Client({ region: 'ru-central1', endpoint: 'https://storage.yandexcloud.net' });
  const key = `leads/${record.createdAt.replace(/[:.]/g, '-')}-${Math.random().toString(36).slice(2, 8)}.json`;
  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: JSON.stringify(record, null, 2),
    ContentType: 'application/json; charset=utf-8',
  }));

  // 2. Если настроен SMTP — дополнительно отправляем письмо.
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, CONTACT_TO_EMAIL } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASS && CONTACT_TO_EMAIL) {
    try {
      const transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT) || 465,
        secure: process.env.SMTP_SECURE !== 'false',
        auth: { user: SMTP_USER, pass: SMTP_PASS },
      });
      const labels = { phone: 'Перезвонить по телефону', email: 'Ответить на Email' };
      await transporter.sendMail({
        from: SMTP_USER,
        to: CONTACT_TO_EMAIL,
        subject: `Обращение с сайта — ${name}`,
        text: [
          'Новое обращение с сайта стоматологического кабинета',
          '',
          `Имя: ${name}`,
          `Контакт: ${contact}`,
          `Способ ответа: ${labels[channel]}`,
          `Сообщение: ${message || 'Не указано'}`,
        ].join('\n'),
      });
      return json(200, { ok: true, mode: 'smtp' });
    } catch (err) {
      console.error('SMTP delivery failed:', err && err.code);
      return json(200, { ok: true, mode: 'saved', warning: 'Письмо не отправлено, заявка сохранена.' });
    }
  }

  return json(200, { ok: true, mode: 'saved' });
};
