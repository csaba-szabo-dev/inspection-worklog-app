import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import { assertValidOrigin } from "@/lib/security/csrf";
import { AuthServiceError, resendVerificationEmail } from "@/lib/services/auth-service";

export async function POST(request: NextRequest) {
  try {
    assertValidOrigin(request);

    const body = await request.json();
    const result = await resendVerificationEmail(body);

    return NextResponse.json({
      message: "Új megerősítő e-mailt küldtünk.",
      email: result.user.email,
      verificationEmailDelivered: result.verificationEmailDelivered,
      verificationUrl: !result.verificationEmailDelivered ? result.verificationUrl : undefined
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

    return NextResponse.json({ error: "Nem sikerült újraküldeni a megerősítő e-mailt." }, { status: 400 });
  }
}
