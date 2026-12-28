import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { LOG_BACKUP_COUNT, LOG_FILE_NAME, LOG_MAX_BYTES } from "./config";

type LogLevel = "info" | "warn" | "error";

function logDirectory(): string {
  if (process.env.VERCEL) {
    return os.tmpdir();
  }

  return path.join(process.cwd(), "logs");
}

function logFilePath(): string {
  return path.join(logDirectory(), LOG_FILE_NAME);
}

function estTimestamp(date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

function callerInfo(): { functionName: string; lineNumber: string } {
  const stack = new Error().stack?.split("\n") ?? [];
  const frame = stack[3] ?? stack[2] ?? "";
  const match =
    frame.match(/at\s+(.*?)\s+\((.*):(\d+):(\d+)\)/) ||
    frame.match(/at\s+(.*):(\d+):(\d+)/);

  if (!match) {
    return { functionName: "unknown", lineNumber: "0" };
  }

  if (match.length === 5) {
    return {
      functionName: match[1] || "anonymous",
      lineNumber: match[3] || "0",
    };
  }

  return {
    functionName: "anonymous",
    lineNumber: match[2] || "0",
  };
}

function rotateIfNeeded(filePath: string): void {
  try {
    if (!fs.existsSync(filePath)) {
      return;
    }

    const size = fs.statSync(filePath).size;
    if (size < LOG_MAX_BYTES) {
      return;
    }

    for (let index = LOG_BACKUP_COUNT; index >= 1; index -= 1) {
      const source = index === 1 ? filePath : `${filePath}.${index - 1}`;
      const target = `${filePath}.${index}`;

      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }

      if (fs.existsSync(source)) {
        fs.renameSync(source, target);
      }
    }
  } catch {
    // Logging must never crash a request.
  }
}

function writeLine(level: LogLevel, message: string, extra?: unknown): void {
  const { functionName, lineNumber } = callerInfo();
  const suffix = extra === undefined ? "" : ` ${safeSerialize(extra)}`;
  const line = `${estTimestamp()} EST [${level}] ${functionName}:${lineNumber} ${message}${suffix}`;

  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }

  try {
    const directory = logDirectory();
    fs.mkdirSync(directory, { recursive: true });
    const filePath = logFilePath();
    rotateIfNeeded(filePath);
    fs.appendFileSync(filePath, `${line}\n`, "utf8");
  } catch {
    // Console logging already happened.
  }
}

function safeSerialize(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export const logger = {
  info(message: string, extra?: unknown) {
    writeLine("info", message, extra);
  },
  warn(message: string, extra?: unknown) {
    writeLine("warn", message, extra);
  },
  error(message: string, extra?: unknown) {
    writeLine("error", message, extra);
  },
};
