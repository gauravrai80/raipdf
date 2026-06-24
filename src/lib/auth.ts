import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import EmailProvider from "next-auth/providers/email";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  theme: {
    logo: "/brand/logo-icon.png",
    colorScheme: "auto",
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  adapter: PrismaAdapter(prisma) as any,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    ...(process.env.BREVO_API_KEY ? [
      EmailProvider({
        from: process.env.EMAIL_FROM || "noreply@raipdf.com",
        sendVerificationRequest: async ({ identifier, url, provider }) => {
          const response = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
              "accept": "application/json",
              "api-key": process.env.BREVO_API_KEY as string,
              "content-type": "application/json"
            },
            body: JSON.stringify({
              sender: {
                email: provider.from,
                name: "RaiPDF"
              },
              to: [{ email: identifier }],
              subject: "Welcome to RaiPDF - Your Sign-in Link",
              htmlContent: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 10px; text-align: center;">
                  <h1 style="color: #f97316; margin-bottom: 10px;">Welcome to RaiPDF!</h1>
                  <p style="font-size: 16px; color: #333; margin-bottom: 30px;">
                    We are thrilled to have you. Click the button below to sign in to your account and start converting your PDFs instantly.
                  </p>
                  <a href="${url}" style="display: inline-block; background-color: #f97316; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 5px; font-size: 16px; font-weight: bold;">
                    Sign in to RaiPDF
                  </a>
                  <p style="font-size: 14px; color: #777; margin-top: 40px;">
                    If you did not request this email, you can safely ignore it.
                  </p>
                </div>
              `
            })
          });

          if (!response.ok) {
            const error = await response.text();
            throw new Error(`Brevo API error: ${error}`);
          }
        }
      })
    ] : []),
    CredentialsProvider({
      name: "Test Account",
      credentials: {
        email: { label: "Email (use test@example.com)", type: "text", placeholder: "test@example.com" },
        password: { label: "Password (use test123)", type: "password", placeholder: "test123" }
      },
      async authorize(credentials) {
        if (credentials?.email === "test@example.com" && credentials?.password === "test123") {
          const user = await prisma.user.upsert({
            where: { email: "test@example.com" },
            update: { plan: "PRO" },
            create: {
              email: "test@example.com",
              name: "Test User",
              plan: "PRO",
            }
          });
          return { id: user.id, email: user.email, name: user.name, plan: user.plan };
        }
        return null;
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        token.plan = (user as any).plan || "FREE";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token) {
        session.user.id = token.id as string;
        session.user.plan = token.plan as string || "FREE";
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
  },
};
