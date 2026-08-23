import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimitAuthRequest } from "@/lib/rate-limit";
import { forgotPasswordInputSchema, validateJsonRequest } from "@/lib/validation";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const validatedInput = await validateJsonRequest(req, forgotPasswordInputSchema);
    if (!validatedInput.success) {
      return validatedInput.response;
    }

    const email = validatedInput.data.email.toLowerCase().trim();
    const limitedResponse = rateLimitAuthRequest(req, email);
    if (limitedResponse) {
      return limitedResponse;
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Return 200 even if user doesn't exist to prevent email enumeration
      return NextResponse.json({ message: "If an account exists, a reset link has been sent." }, { status: 200 });
    }

    // Generate token
    const token = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 1000 * 60 * 60); // 1 hour from now

    // Save token to database
    await prisma.verificationToken.create({
      data: {
        identifier: email,
        token,
        expires,
      },
    });

    // Send email via Brevo
    if (process.env.BREVO_API_KEY) {
      const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || "https://raipdf.netlify.app"}/reset-password?token=${token}&email=${encodeURIComponent(email)}`;
      const logoUrl = `${process.env.NEXT_PUBLIC_APP_URL || "https://raipdf.netlify.app"}/brand/logo-primary.png`;

      try {
        const emailRes = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: {
            "accept": "application/json",
            "api-key": process.env.BREVO_API_KEY as string,
            "content-type": "application/json"
          },
          body: JSON.stringify({
            sender: {
              email: process.env.EMAIL_FROM || "noreply@raipdf.com",
              name: "RaiPDF"
            },
            to: [{ email }],
            subject: "Reset your RaiPDF password",
            htmlContent: `
              <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; border: 1px solid #1e293b; border-radius: 16px; background-color: #020617; color: #f8fafc; text-align: center;">
                <img src="${logoUrl}" alt="RaiPDF Logo" style="height: 70px; width: auto; max-width: 250px; margin-bottom: 24px; display: inline-block;" />
                <h1 style="color: #ffffff; margin-bottom: 12px; font-size: 24px; font-weight: 700;">Password Reset Request</h1>
                <p style="font-size: 16px; color: #94a3b8; margin-bottom: 32px; line-height: 1.6;">
                  We received a request to reset your password for your RaiPDF account. Click the button below to choose a new password. This link will expire in 1 hour.
                </p>
                <a href="${resetUrl}" style="display: inline-block; background: linear-gradient(to right, #38bdf8, #818cf8); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 14px 0 rgba(56, 189, 248, 0.39);">
                  Reset Password
                </a>
                <p style="font-size: 13px; color: #475569; margin-top: 40px;">
                  If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.
                </p>
              </div>
            `
          })
        });
        
        if (!emailRes.ok) {
          const errText = await emailRes.text();
          console.error("Brevo API Error (Reset Password):", emailRes.status, errText);
        } else {
          console.log("Reset password email sent successfully to", email);
        }
      } catch (e) {
        console.error("Failed to send reset email:", e);
      }
    }

    return NextResponse.json({ message: "If an account exists, a reset link has been sent." }, { status: 200 });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ message: "An error occurred." }, { status: 500 });
  }
}
