import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { getSessionResults } from "@/lib/progress";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const results = await getSessionResults(id);
    return NextResponse.json(results);
  } catch (error) {
    return jsonError(error, 404);
  }
}
