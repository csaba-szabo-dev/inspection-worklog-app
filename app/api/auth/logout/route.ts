import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { AUTH_COOKIE_NAME } from "@/lib/auth/session";
import { assertValidOrigin } from "@/lib/security/csrf";

export async function POST(request: NextRequest) {
  assertValidOrigin(request);

  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);

  return NextResponse.json({ success: true });
}
