import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import { AuthServiceError, verifyEmailAddress } from "@/lib/services/auth-service";

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token");
    const user = await verifyEmailAddress({ token });

    return NextResponse.json({
      message: "Az e-mail-cím megerősítése sikeres.",
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        emailVerified: user.emailVerified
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

    return NextResponse.json({ error: "A megerősítés nem sikerült." }, { status: 400 });
  }
}
