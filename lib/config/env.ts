type RequiredEnvName =
  | "DATABASE_URL"
  | "JWT_SECRET"
  | "APP_URL"
  | "EMAIL_FROM";

export function getRequiredEnv(name: RequiredEnvName) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  if (name === "JWT_SECRET" && value.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters.");
  }

  return value;
}

export function getOptionalEnv(
  name: "RESEND_API_KEY" | "EMAIL_VERIFICATION_TOKEN_TTL_HOURS"
) {
  return process.env[name];
}
