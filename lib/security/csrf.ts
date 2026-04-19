import { NextRequest } from "next/server";

import { getRequiredEnv } from "@/lib/config/env";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function assertValidOrigin(request: NextRequest) {
  if (SAFE_METHODS.has(request.method)) {
    return;
  }

  const origin = request.headers.get("origin");

  if (!origin) {
    throw new Error("Missing request origin.");
  }

  const requestOrigin = new URL(origin).origin;
  const allowedOrigins = new Set([
    new URL(getRequiredEnv("APP_URL")).origin,
    request.nextUrl.origin,
    getForwardedOrigin(request)
  ]);

  if (!allowedOrigins.has(requestOrigin)) {
    throw new Error("Invalid request origin.");
  }
}

function getForwardedOrigin(request: NextRequest) {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const forwardedHost = request.headers.get("x-forwarded-host");

  if (!forwardedProto || !forwardedHost) {
    return request.nextUrl.origin;
  }

  return `${forwardedProto}://${forwardedHost}`;
}
