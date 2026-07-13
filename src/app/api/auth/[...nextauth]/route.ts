import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";
import { rateLimitAuthRequest } from "@/lib/rate-limit";

const handler = NextAuth(authOptions);

export { handler as GET };

export async function POST(req: Request, context: unknown) {
  const limitedResponse = rateLimitAuthRequest(req);
  if (limitedResponse) {
    return limitedResponse;
  }

  return handler(req, context);
}
