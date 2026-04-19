import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "A teljes név megadása kötelező.").max(80),
  email: z.string().trim().email("Érvényes e-mail-cím szükséges.").max(120),
  password: z
    .string()
    .min(8, "A jelszónak legalább 8 karakter hosszúnak kell lennie.")
    .max(128)
    .regex(/[A-Z]/, "A jelszónak tartalmaznia kell nagybetűt.")
    .regex(/[a-z]/, "A jelszónak tartalmaznia kell kisbetűt.")
    .regex(/\d/, "A jelszónak tartalmaznia kell számot.")
});

export const loginSchema = z.object({
  email: z.string().trim().email("Érvényes e-mail-cím szükséges."),
  password: z.string().min(8).max(128)
});

export const verifyEmailTokenSchema = z.object({
  token: z.string().trim().min(1, "A megerősítő token hiányzik.")
});

export const resendVerificationSchema = z.object({
  email: z.string().trim().email("Érvényes e-mail-cím szükséges.")
});
