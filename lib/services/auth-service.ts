import { getOptionalEnv, getRequiredEnv } from "@/lib/config/env";
import { prisma } from "@/lib/db/prisma";
import { sendVerificationEmail } from "@/lib/email/verification-email";
import { logger } from "@/lib/logger";
import { hashPassword, verifyPassword } from "@/lib/security/password";
import {
  generateEmailVerificationToken,
  hashVerificationToken
} from "@/lib/security/verification-token";
import {
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  verifyEmailTokenSchema
} from "@/lib/validators/auth";

const DEFAULT_VERIFICATION_TTL_HOURS = 24;

export class AuthServiceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "AuthServiceError";
  }
}

type VerificationIssueResult = {
  delivered: boolean;
  provider: "log" | "resend";
  verificationUrl: string;
};

export async function registerUser(input: unknown) {
  const data = registerSchema.parse(input);
  const normalizedEmail = data.email.toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail }
  });

  if (existing) {
    if (existing.emailVerified) {
      throw new AuthServiceError("Ezzel az e-mail-címmel már létezik fiók.", "EMAIL_IN_USE", 409);
    }

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.user.update({
      where: { email: normalizedEmail },
      data: {
        fullName: data.fullName,
        passwordHash,
        emailVerified: false,
        emailVerifiedAt: null
      }
    });

    const verification = await issueVerificationForUser(user.id, user.email, user.fullName);

    logger.info({ userId: user.id }, "Verification email re-issued for existing unverified user");

    return {
      user,
      verificationEmailDelivered: verification.delivered,
      verificationEmailProvider: verification.provider,
      verificationUrl: verification.verificationUrl
    };
  }

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      fullName: data.fullName,
      passwordHash: await hashPassword(data.password),
      emailVerified: false
    }
  });

  const verification = await issueVerificationForUser(user.id, user.email, user.fullName);

  logger.info({ userId: user.id }, "User registered");

  return {
    user,
    verificationEmailDelivered: verification.delivered,
    verificationEmailProvider: verification.provider,
    verificationUrl: verification.verificationUrl
  };
}

export async function authenticateUser(input: unknown) {
  const data = loginSchema.parse(input);

  const user = await prisma.user.findUnique({
    where: { email: data.email.toLowerCase() }
  });

  if (!user) {
    throw new AuthServiceError("Hibás e-mail-cím vagy jelszó.", "INVALID_CREDENTIALS", 401);
  }

  const isValid = await verifyPassword(data.password, user.passwordHash);

  if (!isValid) {
    throw new AuthServiceError("Hibás e-mail-cím vagy jelszó.", "INVALID_CREDENTIALS", 401);
  }

  if (!user.emailVerified) {
    throw new AuthServiceError(
      "Kérjük, előbb erősítse meg az e-mail-címét.",
      "EMAIL_NOT_VERIFIED",
      403
    );
  }

  logger.info({ userId: user.id }, "User logged in");

  return user;
}

export async function verifyEmailAddress(input: unknown) {
  const data = verifyEmailTokenSchema.parse(input);
  const tokenHash = hashVerificationToken(data.token);
  const now = new Date();

  const verificationToken = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
    include: { user: true }
  });

  if (!verificationToken || verificationToken.expiresAt <= now) {
    if (verificationToken) {
      await prisma.emailVerificationToken.delete({
        where: { id: verificationToken.id }
      });
    }

    throw new AuthServiceError(
      "A megerősítő link érvénytelen vagy lejárt.",
      "INVALID_VERIFICATION_TOKEN",
      400
    );
  }

  const user = await prisma.$transaction(async (transaction) => {
    const updatedUser = await transaction.user.update({
      where: { id: verificationToken.userId },
      data: {
        emailVerified: true,
        emailVerifiedAt: now
      }
    });

    await transaction.emailVerificationToken.deleteMany({
      where: { userId: verificationToken.userId }
    });

    return updatedUser;
  });

  logger.info({ userId: user.id }, "User email verified");

  return user;
}

export async function resendVerificationEmail(input: unknown) {
  const data = resendVerificationSchema.parse(input);
  const normalizedEmail = data.email.toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail }
  });

  if (!user) {
    throw new AuthServiceError("Nem található fiók ezzel az e-mail-címmel.", "USER_NOT_FOUND", 404);
  }

  if (user.emailVerified) {
    throw new AuthServiceError("Ez az e-mail-cím már meg van erősítve.", "EMAIL_ALREADY_VERIFIED", 409);
  }

  const verification = await issueVerificationForUser(user.id, user.email, user.fullName);

  logger.info({ userId: user.id }, "Verification email re-sent");

  return {
    user,
    verificationEmailDelivered: verification.delivered,
    verificationEmailProvider: verification.provider,
    verificationUrl: verification.verificationUrl
  };
}

async function issueVerificationForUser(
  userId: string,
  email: string,
  fullName: string
): Promise<VerificationIssueResult> {
  const { rawToken, tokenHash } = generateEmailVerificationToken();
  const verificationUrl = new URL("/verify-email", getRequiredEnv("APP_URL"));

  verificationUrl.searchParams.set("token", rawToken);

  await prisma.emailVerificationToken.deleteMany({
    where: { userId }
  });

  await prisma.emailVerificationToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt: getVerificationExpiryDate()
    }
  });

  const delivery = await sendVerificationEmail({
    email,
    fullName,
    verificationUrl: verificationUrl.toString()
  });

  return {
    delivered: delivery.delivered,
    provider: delivery.provider,
    verificationUrl: verificationUrl.toString()
  };
}

function getVerificationExpiryDate() {
  const rawHours = getOptionalEnv("EMAIL_VERIFICATION_TOKEN_TTL_HOURS");
  const parsedHours = rawHours ? Number(rawHours) : DEFAULT_VERIFICATION_TTL_HOURS;
  const ttlHours =
    Number.isFinite(parsedHours) && parsedHours > 0 ? parsedHours : DEFAULT_VERIFICATION_TTL_HOURS;

  return new Date(Date.now() + ttlHours * 60 * 60 * 1000);
}
