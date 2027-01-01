import { Resend } from "resend";
import type { AppLanguage } from "@/lib/i18n";

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim().length > 0);
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
  language: AppLanguage;
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { ok: false, error: "EMAIL_NOT_CONFIGURED" };
  }

  const from = process.env.RESEND_FROM?.trim() || "onboarding@resend.dev";
  const resend = new Resend(apiKey);

  const isBn = params.language === "bn";
  const subject = isBn
    ? "পাসওয়ার্ড রিসেট করুন — রসনা ভোজ"
    : "Reset your password — Rosona Bhoj";

  const safeName = params.name.replace(/[<>&"]/g, "");
  const safeUrl = params.resetUrl;

  const html = isBn
    ? `<div style="font-family: sans-serif; color: #1F2421; line-height: 1.6; max-width: 520px; margin: 0 auto;">
        <h2 style="color: #1C4532;">রসনা ভোজ — পাসওয়ার্ড রিসেট</h2>
        <p>প্রিয় ${safeName},</p>
        <p>আপনার পাসওয়ার্ড পরিবর্তনের জন্য একটি অনুরোধ পাওয়া গেছে। নিচের বাটনে চাপ দিয়ে নতুন পাসওয়ার্ড সেট করুন (লিংকটি ১ ঘণ্টা কার্যকর থাকবে):</p>
        <p style="margin: 24px 0;">
          <a href="${safeUrl}" style="background: #1C4532; color: #FFFFFF; padding: 12px 20px; text-decoration: none; border-radius: 6px; display: inline-block;">নতুন পাসওয়ার্ড সেট করুন</a>
        </p>
        <p style="font-size: 13px; color: #5C615D;">আপনি এই অনুরোধ না করে থাকলে ইমেইলটি উপেক্ষা করুন।</p>
      </div>`
    : `<div style="font-family: sans-serif; color: #1F2421; line-height: 1.6; max-width: 520px; margin: 0 auto;">
        <h2 style="color: #1C4532;">Rosona Bhoj — Password Reset</h2>
        <p>Hello ${safeName},</p>
        <p>We received a request to reset your password. Click the button below to choose a new password (valid for 1 hour):</p>
        <p style="margin: 24px 0;">
          <a href="${safeUrl}" style="background: #1C4532; color: #FFFFFF; padding: 12px 20px; text-decoration: none; border-radius: 6px; display: inline-block;">Set new password</a>
        </p>
        <p style="font-size: 13px; color: #5C615D;">If you did not request this, you can safely ignore this email.</p>
      </div>`;

  try {
    const result = await resend.emails.send({
      from,
      to: params.to,
      subject,
      html,
    });
    if (result.error) {
      return { ok: false, error: result.error.message };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "EMAIL_SEND_FAILED" };
  }
}
