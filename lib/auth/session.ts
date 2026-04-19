import { cookies } from "next/headers";

import { verifyAuthToken } from "@/lib/security/jwt";

export const AUTH_COOKIE_NAME = "inspection_session";

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  try {
    const payload = await verifyAuthToken(token);

    return {
      userId: payload.sub,
      email: payload.email,
      fullName: payload.fullName
    };
  } catch {
    return null;
  }
}
