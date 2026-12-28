import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { finishSession } from "@/lib/progress";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const session = await finishSession(id);
    return NextResponse.json(session);
  } catch (error) {
    return jsonError(error, 400);
  }
}
