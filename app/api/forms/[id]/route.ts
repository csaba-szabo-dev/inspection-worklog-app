import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import { getSession } from "@/lib/auth/session";
import { assertValidOrigin } from "@/lib/security/csrf";
import { getSerializedFormById, updateForm } from "@/lib/services/form-service";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Nincs jogosultság." }, { status: 401 });
  }

  const { id } = await params;
  const form = await getSerializedFormById(id, session.userId);

  if (!form) {
    return NextResponse.json({ error: "Az űrlap nem található." }, { status: 404 });
  }

  return NextResponse.json(form);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertValidOrigin(request);

    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Nincs jogosultság." }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const form = await updateForm(id, session.userId, body);

    if (!form) {
      return NextResponse.json({ error: "Az űrlap nem található." }, { status: 404 });
    }

    return NextResponse.json(form);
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
      { error: error instanceof Error ? error.message : "Nem sikerült frissíteni az űrlapot." },
      { status: 400 }
    );
  }
}
