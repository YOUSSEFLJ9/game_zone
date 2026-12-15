import nodemailer from "nodemailer";

// Mail settings come from the environment:
//   MAIL_USER_SERVICE / MAIL_USER_PASSWORD  sign-in for the mail server (required to send)
//   SMTP_HOST (default smtp.gmail.com), SMTP_PORT (default 465), SMTP_SECURE (default true on 465)
//   MAIL_FROM  sender address shown to users (default MAIL_USER_SERVICE)
// Render's free plan blocks ports 25, 465 and 587; a provider that also listens
// on 2525 (for example Brevo) works there.
export function mailConfigured(): boolean {
    return Boolean(process.env.MAIL_USER_SERVICE && process.env.MAIL_USER_PASSWORD);
}

// EMAIL_VERIFICATION=off creates accounts as already verified and sends no code.
// When it isn't set, verification is on only if mail is configured.
export function emailVerificationEnabled(): boolean {
    const setting = (process.env.EMAIL_VERIFICATION || "").toLowerCase();
    if (setting === "off" || setting === "false" || setting === "0") return false;
    if (setting === "on" || setting === "true" || setting === "1") return true;
    return mailConfigured();
}

export const sendEmail = async (to: string, subject: string, html: string) => {
    const port = Number(process.env.SMTP_PORT) || 465;
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port,
        secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
        auth: {
            user: process.env.MAIL_USER_SERVICE,
            pass: process.env.MAIL_USER_PASSWORD
        }
    });

    const from = process.env.MAIL_FROM || process.env.MAIL_USER_SERVICE;
    await transporter.sendMail({
        from: `"GameZone" <${from}>`,
        to: to,
        subject,
        html
    });
};
