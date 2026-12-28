import { NextResponse } from "next/server";
import { logger } from "./logger";

export function jsonError(error: unknown, status = 400) {
  const message = error instanceof Error ? error.message : "Unexpected error";
  logger.error("request failed", { message, status });
  return NextResponse.json({ error: message }, { status });
}
