import { SignJWT, jwtVerify } from "jose";

import { getRequiredEnv } from "@/lib/config/env";

const encoder = new TextEncoder();
const JWT_EXPIRATION = "12h";

export type AuthTokenPayload = {
  sub: string;
  email: string;
  fullName: string;
};

export async function signAuthToken(payload: AuthTokenPayload) {
  const secret = getRequiredEnv("JWT_SECRET");

  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRATION)
    .sign(encoder.encode(secret));
}

export async function verifyAuthToken(token: string) {
  const secret = getRequiredEnv("JWT_SECRET");
  const { payload } = await jwtVerify<AuthTokenPayload>(token, encoder.encode(secret));
  return payload;
}
