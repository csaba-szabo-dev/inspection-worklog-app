import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import { AUTH_COOKIE_NAME } from "@/lib/auth/session";
import { logger } from "@/lib/logger";
import { assertValidOrigin } from "@/lib/security/csrf";
import { signAuthToken } from "@/lib/security/jwt";
import { AuthServiceError, authenticateUser } from "@/lib/services/auth-service";

export async function POST(request: NextRequest) {
  try {
    assertValidOrigin(request);

    const body = await request.json();
    const user = await authenticateUser(body);
    const token = await signAuthToken({
      sub: user.id,
      email: user.email,
      fullName: user.fullName
    });

    const cookieStore = await cookies();
    cookieStore.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName
      }
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: "Sikertelen ellenőrzés.", details: error.flatten() },
        { status: 400 }
      );
    }

    if (error instanceof AuthServiceError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }

    logger.error({ error }, "Unexpected login error");

    return NextResponse.json({ error: "A bejelentkezés sikertelen." }, { status: 401 });
  }
}
