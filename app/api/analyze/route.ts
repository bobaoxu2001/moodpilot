import { NextResponse } from "next/server";
import { analyzeMessage } from "@/lib/analyzeMessage";
import type { AnalyzeRequest } from "@/lib/analyzeMessage";
import { createRequestWindow } from "@/lib/requestWindow";

const MAX_MESSAGE_LENGTH = 5_000;
const MAX_CONTEXT_LENGTH = 1_000;
const VALID_TONES = new Set(["warm", "direct", "professional", "boundary"]);
const retryAfterSeconds = createRequestWindow(30, 60_000);

export async function POST(request: Request) {
  let body: Partial<AnalyzeRequest>;

  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return NextResponse.json(
      { error: "Content-Type must be application/json." },
      { status: 415 }
    );
  }

  const clientId = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const retryAfter = retryAfterSeconds(clientId, Date.now());
  if (retryAfter) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (!message) {
    return NextResponse.json(
      { error: "message is required." },
      { status: 400 }
    );
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: `message must be ${MAX_MESSAGE_LENGTH} characters or fewer.` },
      { status: 413 }
    );
  }

  const context = typeof body.context === "string" ? body.context.trim() : undefined;
  if (context && context.length > MAX_CONTEXT_LENGTH) {
    return NextResponse.json(
      { error: `context must be ${MAX_CONTEXT_LENGTH} characters or fewer.` },
      { status: 413 }
    );
  }

  if (body.preferredTone !== undefined && !VALID_TONES.has(body.preferredTone)) {
    return NextResponse.json({ error: "preferredTone is invalid." }, { status: 400 });
  }

  return NextResponse.json(
    analyzeMessage({
      message,
      context,
      preferredTone: body.preferredTone,
    })
  );
}
