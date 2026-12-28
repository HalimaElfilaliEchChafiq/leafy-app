import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default function LoginPage() {
  return (
    <div className="grid flex-1 place-items-center px-5">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl">Shop office</h1>
        <LoginForm />
      </div>
    </div>
  );
}
