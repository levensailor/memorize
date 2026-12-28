import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { submitAnswer } from "@/lib/progress";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as { answers?: unknown };

    if (!Array.isArray(body.answers) || body.answers.some((item) => typeof item !== "string")) {
      return jsonError(new Error("answers must be an array of strings"), 400);
    }

    const result = await submitAnswer(id, body.answers);
    return NextResponse.json(result);
  } catch (error) {
    return jsonError(error, 400);
  }
}
