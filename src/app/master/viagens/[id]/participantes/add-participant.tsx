"use client";

import { startTransition, useActionState, useState } from "react";
import { addParticipant } from "@/app/master/actions";
import { Button } from "@/components/ui";
import { Sheet } from "@/components/sheet";
import { TextField } from "@/components/text-field";
import { Plus } from "@/components/icons";

export function AddParticipant({ tripId }: { tripId: number }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(addParticipant.bind(null, tripId), undefined);
  return (
    <>
      <Button variant="tonal" className="mt-5 w-full" onClick={() => setOpen(true)}>
        <Plus size={20} />
        Adicionar quem está sem celular
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Adicionar participante">
        <form
          className="mt-4 flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            startTransition(() => action(fd));
          }}
        >
          <TextField label="Nome" name="firstName" required maxLength={30} autoFocus autoCapitalize="words" />
          <TextField label="Sobrenome" name="lastName" required maxLength={30} autoCapitalize="words" />
          <p className="text-on-surface-variant">
            Você marca os avistamentos por essa pessoa. Se ela conseguir um celular, basta entrar com o mesmo nome.
          </p>
          {state?.error && (
            <p role="alert" className="text-error">
              {state.error}
            </p>
          )}
          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" variant="text" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              Adicionar
            </Button>
          </div>
        </form>
      </Sheet>
    </>
  );
}
