import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import * as schema from "./db";
import { emailConfigured, sendAccountEmail } from "./email";
function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32)
    throw new Error(
      "Set BETTER_AUTH_SECRET to a unique secret of at least 32 characters.",
    );
  return betterAuth({
    database: drizzleAdapter(schema.db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: emailConfigured(),
      sendResetPassword: async ({ user, url }) => {
        await sendAccountEmail(
          user.email,
          "Reset your password",
          "Use this link to reset your password: " + url,
        );
      },
    },
    emailVerification: emailConfigured()
      ? {
          sendOnSignUp: true,
          sendOnSignIn: true,
          autoSignInAfterVerification: true,
          sendVerificationEmail: async ({ user, url }) => {
            await sendAccountEmail(
              user.email,
              "Verify your email",
              "Verify your email address: " + url,
            );
          },
        }
      : undefined,
    secret,
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  });
}
let instance: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
  return (instance ??= createAuth());
}
