// Netlify runs this automatically every time a form on the site is submitted
// (the file name "submission-created" is what tells Netlify to do that).
//
// It sends the visitor a short bilingual confirmation email from your Gmail,
// but only if they typed an email address in the contact form.
//
// Needs two environment variables set in Netlify (never commit these):
//   GMAIL_USER          your Gmail address, e.g. safalghimire2007@gmail.com
//   REPLY_FROM          optional; where customers' replies go (default info@safalsites.com).
//   GMAIL_APP_PASSWORD  a 16-character Gmail "App password" (not your normal password)
// If either is missing, the function does nothing and the form still works.

import nodemailer from "nodemailer";

const SITE = "https://safalsites.com/";
const LINE_ID = "@709xqgza";
// Only plain addresses like name@example.com: no spaces, quotes, brackets,
// commas, semicolons or comments that could sneak in extra recipients.
const EMAIL_RE = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

// Keep visitor-typed text short and on one line before it goes into an email.
const clean = (value, max) =>
  String(value ?? "").replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim().slice(0, max);

export function buildReply(data) {
  const name = clean(data.name, 40);
  const greetingJa = name ? `${name} 様` : "お客様";
  const greetingEn = name ? `Hi ${name},` : "Hi,";

  const text = [
    greetingJa,
    "",
    "SafalSitesへお問い合わせいただき、ありがとうございます。",
    "内容を確認して、24時間以内にご連絡いたします。",
    "お急ぎの場合は、LINEでお気軽にどうぞ。",
    "",
    `LINE：${LINE_ID}`,
    `制作例：${SITE}`,
    "",
    "──────────────",
    "",
    greetingEn,
    "",
    "Thank you for contacting SafalSites.",
    "I'll read your message and get back to you within 24 hours.",
    "In a hurry? Message me on LINE.",
    "",
    `LINE: ${LINE_ID}`,
    `Examples: ${SITE}`,
    "",
    "SafalSites サファル / Safal",
    "",
    "※このメールは自動送信です。/ This is an automatic reply.",
  ].join("\n");

  return {
    subject: "【SafalSites】お問い合わせありがとうございます / Thank you for your message",
    text,
  };
}

export const handler = async (event) => {
  let payload;
  try {
    payload = JSON.parse(event.body || "{}").payload || {};
  } catch {
    return { statusCode: 200, body: "ignored: bad body" };
  }

  if (payload.form_name !== "contact") return { statusCode: 200, body: "ignored: other form" };

  const data = payload.data || {};
  const to = clean(data.email, 254);
  if (!EMAIL_RE.test(to)) return { statusCode: 200, body: "no reply: no valid email" };

  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    console.log("Auto-reply skipped: GMAIL_USER or GMAIL_APP_PASSWORD is not set.");
    return { statusCode: 200, body: "no reply: not configured" };
  }

  const { subject, text } = buildReply(data);
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass: pass.replace(/\s+/g, "") },
    });
    // Sent from the Gmail address itself (passes spam checks); replies go to info@.
    // safalsites.com's SPF only allows Namecheap forwarding, so "From: info@" lands in spam.
    const replyTo = process.env.REPLY_FROM || "info@safalsites.com";
    await transporter.sendMail({ from: `"SafalSites" <${user}>`, to, replyTo, subject, text });
    console.log("Auto-reply sent.");
  } catch (err) {
    // Never fail the submission because of the email; just log it.
    console.log("Auto-reply failed:", err && err.message);
  }
  return { statusCode: 200, body: "ok" };
};
