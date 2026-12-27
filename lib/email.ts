import nodemailer from "nodemailer";
export async function sendAccountEmail(
  to: string,
  subject: string,
  text: string,
) {
  const url = process.env.SMTP_URL,
    from = process.env.EMAIL_FROM;
  if (!url || !from) throw new Error("Email delivery is not configured");
  const transport = nodemailer.createTransport(url);
  await transport.sendMail({ from, to, subject, text });
}
export function emailConfigured() {
  return !!process.env.SMTP_URL && !!process.env.EMAIL_FROM;
}
