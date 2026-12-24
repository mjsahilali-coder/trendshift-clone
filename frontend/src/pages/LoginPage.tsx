import React from "react";
import { LoginForm } from "@/components/LoginForm";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export default function LoginPage() {
  useDocumentTitle("Sign in | Trendshift");
  return <LoginForm />;
}
