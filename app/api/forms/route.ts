import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import { getSession } from "@/lib/auth/session";
import { assertValidOrigin } from "@/lib/security/csrf";
import { createForm, listFormsForUser } from "@/lib/services/form-service";

export async function GET() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Nincs jogosultság." }, { status: 401 });
  }

  const forms = await listFormsForUser(session.userId);
  return NextResponse.json(forms);
}

export async function POST(request: NextRequest) {
  try {
    assertValidOrigin(request);

    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Nincs jogosultság." }, { status: 401 });
    }

    const body = await request.json();
    const form = await createForm(session.userId, body);

    return NextResponse.json(form, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Sikertelen ellenőrzés.",
          fieldErrors: error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Nem sikerült létrehozni az űrlapot." },
      { status: 400 }
    );
  }
}
