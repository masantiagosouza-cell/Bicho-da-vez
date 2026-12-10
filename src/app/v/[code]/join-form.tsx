"use client";

import { useActionState, useState } from "react";
import { joinTrip } from "../actions";
import { avatarDataUri, avatarSeed } from "@/lib/avatar";
import { Button } from "@/components/ui";
import { TextField } from "@/components/text-field";
import { Refresh } from "@/components/icons";

export function JoinForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState(joinTrip.bind(null, code), undefined);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [variant, setVariant] = useState(0);

  const seed = firstName.trim() || lastName.trim() ? avatarSeed(firstName, lastName, variant) : `?#${variant}`;

  return (
    <form action={action} className="mt-8 flex flex-1 flex-col">
      <div className="flex flex-col items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatarDataUri(seed)} alt="Prévia do seu avatar" width={112} height={112} className="rounded-full" />
        <button
          type="button"
          onClick={() => setVariant((v) => v + 1)}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-lg font-medium text-primary hover:bg-primary/5"
        >
          <Refresh size={22} />
          Trocar avatar
        </button>
      </div>
      <input type="hidden" name="avatarVariant" value={variant} />

      <div className="mt-8 flex flex-col gap-5">
        <TextField
          label="Nome"
          name="firstName"
          autoComplete="given-name"
          autoCapitalize="words"
          maxLength={30}
          required
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          error={state?.field === "firstName" ? state.error : undefined}
        />
        <TextField
          label="Sobrenome"
          name="lastName"
          autoComplete="family-name"
          autoCapitalize="words"
          maxLength={30}
          required
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          error={state?.field === "lastName" ? state.error : undefined}
        />
        <p className="px-1 text-on-surface-variant">
          Trocou de celular? É só entrar de novo com o mesmo nome e sobrenome que seus pontos voltam.
        </p>
        {state?.error && !state.field && (
          <p role="alert" className="rounded-2xl bg-rara-bg px-4 py-3 text-rara-fg">
            {state.error}
          </p>
        )}
      </div>

      <Button type="submit" className="mt-10 min-h-14 w-full text-lg" disabled={pending}>
        {pending ? "Entrando…" : "Entrar no jogo"}
      </Button>
    </form>
  );
}
