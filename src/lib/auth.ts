import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { rateLimitAuthAccount, resetAuthAccountRateLimit } from "@/lib/rate-limit";
import { credentialsLoginSchema } from "@/lib/validation";
import bcrypt from "bcryptjs";

const testAccountEmail = process.env.TEST_ACCOUNT_EMAIL;
const testAccountPassword = process.env.TEST_ACCOUNT_PASSWORD;
const isTestAccountEnabled =
  process.env.NODE_ENV === "development" && testAccountEmail && testAccountPassword;

export const authOptions: NextAuthOptions = {
  theme: {
    logo: "/brand/logo-icon.png",
    colorScheme: "auto",
  },
  pages: {
    signIn: '/login',
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  adapter: PrismaAdapter(prisma) as any,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    CredentialsProvider({
      name: "Email and Password",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "you@example.com" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        const validatedCredentials = credentialsLoginSchema.safeParse(credentials);
        if (!validatedCredentials.success) {
          throw new Error("Missing credentials");
        }
        const { password } = validatedCredentials.data;
        const email = validatedCredentials.data.email.toLowerCase().trim();

        const authLimitResponse = rateLimitAuthAccount(email);
        if (authLimitResponse) {
          throw new Error("Too many login attempts. Please wait before trying again.");
        }

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.password) {
          throw new Error("Invalid credentials");
        }

        const isValid = await bcrypt.compare(password, user.password);

        if (!isValid) {
          throw new Error("Invalid credentials");
        }

        resetAuthAccountRateLimit(email);

        return { id: user.id, email: user.email, name: user.name, plan: user.plan };
      }
    }),
    ...(isTestAccountEnabled ? [
      CredentialsProvider({
        id: "test-account",
        name: "Test Account",
        credentials: {
          email: { label: "Email", type: "text" },
          password: { label: "Password", type: "password" }
        },
        async authorize(credentials) {
          if (credentials?.email === testAccountEmail && credentials?.password === testAccountPassword) {
            const user = await prisma.user.upsert({
              where: { email: testAccountEmail },
              update: { plan: "PRO" },
              create: {
                email: testAccountEmail,
                name: "Test User",
                plan: "PRO",
              }
            });
            return { id: user.id, email: user.email, name: user.name, plan: user.plan };
          }
          return null;
        }
      })
    ] : [])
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
