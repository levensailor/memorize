import { NextRequest, NextResponse } from "next/server";
import { DIFFICULTIES, type Difficulty } from "@/lib/config";
import { jsonError } from "@/lib/http";
import { logger } from "@/lib/logger";
import { startSession } from "@/lib/progress";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { difficulty?: string };
    const difficulty = body.difficulty as Difficulty;

    if (!DIFFICULTIES.includes(difficulty)) {
      return jsonError(new Error("Choose easy, medium, or hard."), 400);
    }

    logger.info("POST /api/sessions", { difficulty });
    const session = await startSession(difficulty);
    return NextResponse.json(session, { status: 201 });
  } catch (error) {
    return jsonError(error, 500);
  }
}
