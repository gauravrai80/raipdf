import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rateLimitAuthenticatedRequest } from "@/lib/rate-limit";
import { historyInputSchema, validateJsonRequest } from "@/lib/validation";

// GET: Retrieve user history
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limitedResponse = rateLimitAuthenticatedRequest(req, session.user.id);
    if (limitedResponse) {
      return limitedResponse;
    }

    const history = await prisma.history.findMany({
      where: { userId: session.user.id },
      orderBy: { date: "desc" },
      take: 50, // limit to last 50 entries
    });

    return NextResponse.json({ history });
  } catch (error) {
    console.error("Fetch history error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Add to user history
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limitedResponse = rateLimitAuthenticatedRequest(req, session.user.id);
    if (limitedResponse) {
      return limitedResponse;
    }

    const validatedInput = await validateJsonRequest(req, historyInputSchema);
    if (!validatedInput.success) {
      return validatedInput.response;
    }
    const { operation } = validatedInput.data;

    const newHistory = await prisma.history.create({
      data: {
        userId: session.user.id,
        operation,
      },
    });

    return NextResponse.json({ success: true, history: newHistory });
  } catch (error) {
    console.error("Create history error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
