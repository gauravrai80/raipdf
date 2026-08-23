import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimitAuthRequest } from "@/lib/rate-limit";
import { registerInputSchema, validateJsonRequest } from "@/lib/validation";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const validatedInput = await validateJsonRequest(req, registerInputSchema);
    if (!validatedInput.success) {
      return validatedInput.response;
    }

    const { password, name } = validatedInput.data;
    const email = validatedInput.data.email.toLowerCase().trim();
    const limitedResponse = rateLimitAuthRequest(req, email);
    if (limitedResponse) {
      return limitedResponse;
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json({ message: "User already exists." }, { status: 409 });
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create the user
    const newUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name: name || email.split("@")[0],
      },
    });

    // Send Welcome Email via Brevo
    if (process.env.BREVO_API_KEY) {
      const loginUrl = `${process.env.NEXT_PUBLIC_APP_URL || "https://raipdf.netlify.app"}/login`;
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
            to: [{ email: newUser.email }],
            subject: "Welcome to RaiPDF! Let's get started.",
            htmlContent: `
              <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; border: 1px solid #1e293b; border-radius: 16px; background-color: #020617; color: #f8fafc; text-align: center;">
                <img src="${logoUrl}" alt="RaiPDF Logo" style="height: 70px; width: auto; max-width: 250px; margin-bottom: 24px; display: inline-block;" />
                <h1 style="color: #ffffff; margin-bottom: 12px; font-size: 24px; font-weight: 700;">Welcome to RaiPDF!</h1>
                <p style="font-size: 16px; color: #94a3b8; margin-bottom: 32px; line-height: 1.6;">
                  We are thrilled to have you on board! Your account has been successfully created. Dive in and start converting, merging, and editing your PDFs instantly.
                </p>
                <a href="${loginUrl}" style="display: inline-block; background: linear-gradient(to right, #38bdf8, #818cf8); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 14px 0 rgba(56, 189, 248, 0.39);">
                  Login to Your Account
                </a>
                <p style="font-size: 13px; color: #475569; margin-top: 40px;">
                  If you did not request this email, you can safely ignore it.
                </p>
              </div>
            `
          })
        });
        
        if (!emailRes.ok) {
          const errText = await emailRes.text();
          console.error("Brevo API Error:", emailRes.status, errText);
        } else {
          console.log("Welcome email sent successfully to", newUser.email);
        }
      } catch (e) {
        console.error("Failed to send welcome email:", e);
      }
    }

    return NextResponse.json(
      { message: "User registered successfully.", user: { id: newUser.id, email: newUser.email } },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json({ message: "An error occurred during registration." }, { status: 500 });
  }
}
