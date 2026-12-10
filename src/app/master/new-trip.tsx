"use client";

import { useActionState, useState } from "react";
import { createTrip } from "./actions";
import { Button } from "@/components/ui";
import { Sheet } from "@/components/sheet";
import { TextField } from "@/components/text-field";
import { Plus } from "@/components/icons";

export function NewTripButton() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createTrip, undefined);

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
          <p className="text-on-surface-variant">
            A viagem começa sem mergulhos. Você adiciona cada um no barco, na hora.
          </p>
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
