"use client";

import { useActionState, useState } from "react";
import { createTrip } from "./actions";
import { Button, cx } from "@/components/ui";
import type { TripMode } from "@/db/schema";
import { Sheet } from "@/components/sheet";
import { TextField } from "@/components/text-field";
import { Plus } from "@/components/icons";

const MODES: { value: TripMode; title: string; text: string }[] = [
  {
    value: "viagem",
    title: "Viagem toda",
    text: "Todos os bichos do catálogo valem a viagem inteira. Ideal para viagens curtas.",
  },
  {
    value: "mergulho",
    title: "Por mergulho",
    text: "Você escolhe 6 cartas para cada mergulho, no barco. Para viagens longas.",
  },
];

export function NewTripButton() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createTrip, undefined);
  // Controlado: o formulário é limpo depois da ação, a escolha não pode voltar sozinha.
  const [mode, setMode] = useState<TripMode>("viagem");

  return (
    <>
      <Button className="mt-6 w-full" onClick={() => setOpen(true)}>
        <Plus size={20} />
        Nova viagem
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Nova viagem">
        <form action={action} className="mt-4 flex flex-col gap-4">
          <TextField
            label="Nome da viagem"
            name="name"
            placeholder="Angra · Janeiro"
            required
            maxLength={60}
            autoFocus
            error={state?.error}
          />
          <fieldset>
            <legend className="mb-2 px-1 text-sm font-medium text-on-surface-variant">Como pontua</legend>
            <div className="flex flex-col gap-2">
              {MODES.map((m) => (
                <label
                  key={m.value}
                  className={cx(
                    "flex cursor-pointer flex-col rounded-2xl border px-4 py-3",
                    "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-primary",
                    mode === m.value ? "border-2 border-primary bg-primary/5" : "border-outline-variant",
                  )}
                >
                  <input
                    type="radio"
                    name="mode"
                    value={m.value}
                    checked={mode === m.value}
                    onChange={() => setMode(m.value)}
                    className="sr-only"
                  />
                  <span className="text-lg font-medium">{m.title}</span>
                  <span className="text-on-surface-variant">{m.text}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" variant="text" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Criando…" : "Criar viagem"}
            </Button>
          </div>
        </form>
      </Sheet>
    </>
  );
}
