"use client";

import { useActionState } from "react";
import { login } from "../actions";
import { Button } from "@/components/ui";
import { TextField } from "@/components/text-field";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="flex flex-col gap-6">
      <TextField
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        autoFocus
        error={state?.error}
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
