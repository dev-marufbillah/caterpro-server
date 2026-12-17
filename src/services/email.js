async function sendEmail(to, subject, html){
  if(!process.env.SMTP_HOST) { console.log(`[email-skip] To: ${to} Subject: ${subject}`); return false; }
  try{
    const nodemailer = require('nodemailer');
    const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: 587, secure:false, auth:{ user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
    await t.sendMail({ from: process.env.SMTP_USER, to, subject, html }); return true;
  }catch(e){ console.error('Email failed', e.message); return false; }
}
module.exports = { sendEmail };
