import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import { getRequiredEnv } from "@/lib/config/env";
import { logger } from "@/lib/logger";
import { assertValidOrigin } from "@/lib/security/csrf";
import { AuthServiceError, registerUser } from "@/lib/services/auth-service";

export async function POST(request: NextRequest) {
  try {
    assertValidOrigin(request);

    const body = await request.json();
    const result = await registerUser(body);
    const nextStepUrl = new URL("/verify-email/sent", getRequiredEnv("APP_URL"));

    nextStepUrl.searchParams.set("email", result.user.email);

    if (!result.verificationEmailDelivered) {
      nextStepUrl.searchParams.set("verifyUrl", result.verificationUrl);
    }

    return NextResponse.json(
      {
        message:
          "A regisztráció sikeres. Küldtünk egy megerősítő e-mailt, kérjük aktiválja a fiókját.",
        user: {
          id: result.user.id,
          email: result.user.email,
          fullName: result.user.fullName,
          emailVerified: result.user.emailVerified
        },
        verificationEmailDelivered: result.verificationEmailDelivered,
        nextStepUrl: nextStepUrl.toString(),
        verificationUrl: !result.verificationEmailDelivered ? result.verificationUrl : undefined
      },
      {
        status: 201,
        headers: {
          Location: `${getRequiredEnv("APP_URL")}/verify-email/sent`
        }
      }
    );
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

    logger.error(
      {
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined
      },
      "Unexpected registration error"
    );

    return NextResponse.json({ error: "A regisztráció sikertelen." }, { status: 400 });
  }
}
