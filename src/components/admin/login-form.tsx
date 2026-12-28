"use client";

import { useActionState } from "react";
import { loginAction } from "@/server/admin-actions";
import { Button } from "../ui";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {});
  return (
    <form action={action} className="mt-6">
      <label className="text-sm font-bold">
        Password
        <input
          type="password"
          name="password"
          required
          autoComplete="current-password"
          className="mt-1.5 field font-normal"
        />
      </label>
      <p role="alert" className="mt-2 min-h-6 text-sm text-danger">
        {state.error}
      </p>
      <Button type="submit" disabled={pending} className="mt-2 w-full">
        {pending ? "Signing in" : "Sign in"}
      </Button>
    </form>
  );
}
