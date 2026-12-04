import nodemailer from 'nodemailer';

function getSmtpConfig() {
  const host = Bun.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(Bun.env.SMTP_PORT ?? 465);
  const user = Bun.env.SMTP_USER?.trim() || '';
  const pass = Bun.env.SMTP_PASS?.trim() || '';
  const from = Bun.env.SMTP_FROM?.trim() || (user ? `Cadence Calendar <${user}>` : '');
  return { host, port, user, pass, from };
}

export function isSmtpConfigured(): boolean {
  const { user, pass } = getSmtpConfig();
  return Boolean(user && pass);
}

export async function sendOtpEmail(
  toEmail: string,
  fullName: string,
  otp: string,
  expiresMinutes = 10
): Promise<void> {
  const { host, port, user, pass, from } = getSmtpConfig();
  if (!user || !pass) {
    throw new Error(
      'SMTP email is not configured. Set SMTP_USER and SMTP_PASS in backend/.env.'
    );
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from,
    to: toEmail,
    subject: `${otp} is your Cadence verification code`,
    text: `Hi ${fullName},\n\nYour Cadence registration OTP is: ${otp}\n\nThis code expires in ${expiresMinutes} minutes. Do not share this code with anyone.\n\n— Cadence College Calendar`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #F9F6F0; border: 1px solid #E4DDD0; border-radius: 16px; color: #171412;">
        <p style="font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #E85D3F; margin: 0 0 8px;">Cadence College Calendar</p>
        <h2 style="margin: 0 0 12px; font-size: 20px;">Verify your email address</h2>
        <p style="font-size: 14px; color: #635B52; line-height: 1.5; margin: 0 0 20px;">
          Hi ${fullName}, enter the One-Time Password below to complete your registration:
        </p>
        <div style="background: #FFFDF9; border: 1px solid #E4DDD0; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 20px;">
          <span style="font-family: monospace; font-size: 32px; font-weight: 700; letter-spacing: 0.25em; color: #171412;">${otp}</span>
        </div>
        <p style="font-size: 12px; color: #8C8275; margin: 0;">
          This code expires in <strong>${expiresMinutes} minutes</strong>. If you did not request this, you can safely ignore this email.
        </p>
      </div>
    `,
  });
}
