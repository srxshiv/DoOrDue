import type { Metadata } from "next";
import { AuthStage } from "@/features/auth/components/auth-stage";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <AuthStage title={["Forgot", "your", { marked: "password?" }]}>
      <ForgotPasswordForm />
    </AuthStage>
  );
}
