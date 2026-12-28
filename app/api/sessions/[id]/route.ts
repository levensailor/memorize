import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { getSessionState } from "@/lib/progress";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const session = await getSessionState(id);
    return NextResponse.json(session);
  } catch (error) {
    return jsonError(error, 404);
  }
}
