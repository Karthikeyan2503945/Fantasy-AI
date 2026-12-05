import nodemailer from 'nodemailer';

/**
 * Send password reset email via Resend API, SMTP (nodemailer), or structured dev-only log fallback.
 * Never throws secrets to logs in production.
 */
export async function sendPasswordResetEmail({ email, resetUrl }) {
  const fromAddress = process.env.MAIL_FROM || 'Fantasy AI <no-reply@fantasy-ai.app>';
  const subject = 'Reset your Fantasy AI password';
  const text = [
    'You requested a password reset for your Fantasy AI account.',
    '',
    `Open the link below within 30 minutes to choose a new password:`,
    resetUrl,
    '',
    'If you did not request this, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family: Inter, -apple-system, sans-serif; color: #1f2937; max-width: 520px; margin: 0 auto; padding: 24px;">
      <h2 style="margin-bottom: 12px; font-size: 20px;">Reset your Fantasy AI password</h2>
      <p style="font-size: 14px; line-height: 1.6;">
        We received a request to reset your password. Use the button below within 30 minutes to set a new password.
      </p>
      <p style="margin: 24px 0;">
        <a href="${resetUrl}" style="display: inline-block; background: #18181b; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 10px; font-weight: 600; font-size: 14px;">
          Reset Password
        </a>
      </p>
      <p style="font-size: 12px; color: #6b7280; word-break: break-all;">
        Or copy this link: ${resetUrl}
      </p>
    </div>
  `;

  // 1. Prefer Resend HTTP API if configured
  if (process.env.RESEND_API_KEY) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [email],
        subject,
        text,
        html,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Resend delivery failed (${response.status}): ${errText}`);
    }

    return { delivered: true, transport: 'resend' };
  }

  // 2. Fallback to SMTP via nodemailer if configured
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const port = Number(process.env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: fromAddress,
      to: email,
      subject,
      text,
      html,
    });

    return { delivered: true, transport: 'smtp' };
  }

  // 3. Structured dev-only log fallback when mail is unconfigured
  if (process.env.NODE_ENV !== 'production') {
    console.info(
      JSON.stringify({
        event: 'password_reset_email_dev_fallback',
        email,
        resetUrl,
        note: 'Configure RESEND_API_KEY or SMTP_* to deliver emails externally.',
      })
    );
  } else {
    console.warn(
      JSON.stringify({
        event: 'password_reset_mail_unconfigured',
        email,
      })
    );
  }

  return { delivered: false, transport: 'dev_log' };
}
