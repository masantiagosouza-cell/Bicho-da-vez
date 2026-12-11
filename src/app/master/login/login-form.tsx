"use client";

import { useActionState, useState } from "react";
import { login } from "../actions";
import { Button } from "@/components/ui";
import { TextField } from "@/components/text-field";
import { Eye, EyeOff } from "@/components/icons";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const [visible, setVisible] = useState(false);
  // O erro some quando a pessoa volta a digitar; reaparece se a nova tentativa falhar.
  const [typing, setTyping] = useState(false);
  const error = !typing && !pending ? state?.error : undefined;

  return (
    <form action={action} onSubmit={() => setTyping(false)} className="flex flex-col gap-6">
      <TextField
        label="Senha"
        name="password"
        type={visible ? "text" : "password"}
        autoComplete="current-password"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        autoFocus
        error={error}
        onChange={() => setTyping(true)}
        trailing={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={visible}
            className="inline-flex size-11 items-center justify-center rounded-full text-on-surface-variant hover:bg-on-surface/5 focus-visible:outline-3 focus-visible:outline-primary"
          >
            {visible ? <EyeOff size={22} /> : <Eye size={22} />}
          </button>
        }
      />
      <Button type="submit" disabled={pending} aria-busy={pending}>
        {pending && (
          <span
            className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden="true"
          />
        )}
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
