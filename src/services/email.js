async function sendEmail(to, subject, html){
  if(!process.env.SMTP_HOST) { console.log(`[email-skip] To: ${to} Subject: ${subject}`); return false; }
  try{
    const nodemailer = require('nodemailer');
    const port=Number(process.env.SMTP_PORT||587);
    const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure:port===465, auth:{ user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }, tls:{ minVersion:'TLSv1.2' } });
    await t.sendMail({ from: process.env.SMTP_FROM||process.env.SMTP_USER, to, subject, html }); return true;
  }catch(e){ console.error('Email failed', e.message); return false; }
}
module.exports = { sendEmail };
