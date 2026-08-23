import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimitAuthRequest } from "@/lib/rate-limit";
import { resetPasswordInputSchema, validateJsonRequest } from "@/lib/validation";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const validatedInput = await validateJsonRequest(req, resetPasswordInputSchema);
    if (!validatedInput.success) {
      return validatedInput.response;
    }

    const { token, newPassword } = validatedInput.data;
    const email = validatedInput.data.email.toLowerCase().trim();
    const limitedResponse = rateLimitAuthRequest(req, email);
    if (limitedResponse) {
      return limitedResponse;
    }

    // Find the token
    const verificationToken = await prisma.verificationToken.findFirst({
      where: {
        identifier: email,
        token,
      },
    });

    if (!verificationToken) {
      return NextResponse.json({ message: "Invalid or expired reset token." }, { status: 400 });
    }

    // Check expiry
    if (new Date(verificationToken.expires) < new Date()) {
      await prisma.verificationToken.delete({
        where: { id: verificationToken.id }
      });
      return NextResponse.json({ message: "Reset token has expired." }, { status: 400 });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update user password
    await prisma.user.update({
      where: { email },
      data: { password: hashedPassword },
    });

    // Delete token so it can't be reused
    await prisma.verificationToken.delete({
      where: { id: verificationToken.id },
    });

    return NextResponse.json({ message: "Password updated successfully." }, { status: 200 });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json({ message: "An error occurred." }, { status: 500 });
  }
}
