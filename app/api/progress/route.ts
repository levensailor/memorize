import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { getProgress } from "@/lib/progress";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const progress = await getProgress();
    return NextResponse.json(progress);
  } catch (error) {
    return jsonError(error, 500);
  }
}
