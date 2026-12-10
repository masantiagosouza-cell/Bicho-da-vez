"use client";

import { useActionState, useState, useTransition } from "react";
import { removeParticipant, renameParticipant } from "@/app/master/actions";
import { Button } from "@/components/ui";
import { Sheet } from "@/components/sheet";
import { TextField } from "@/components/text-field";

export function ParticipantAdmin({
  participantId,
  firstName,
  lastName,
}: {
  participantId: number;
  firstName: string;
  lastName: string;
}) {
  const [state, action, pending] = useActionState(renameParticipant.bind(null, participantId), undefined);
  const [first, setFirst] = useState(firstName);
  const [last, setLast] = useState(lastName);
  const [confirm, setConfirm] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [removing, start] = useTransition();

  return (
    <>
      <h2 className="mt-10 text-xl">Renomear</h2>
      <p className="text-on-surface-variant">Use para resolver dois participantes com o mesmo nome completo.</p>
      <form action={action} className="mt-4 flex flex-col gap-4">
        <TextField
          label="Nome"
          name="firstName"
          value={first}
          onChange={(e) => setFirst(e.target.value)}
          required
          maxLength={30}
        />
        <TextField
          label="Sobrenome"
          name="lastName"
          value={last}
          onChange={(e) => setLast(e.target.value)}
          required
          maxLength={30}
        />
        {state?.error && (
          <p role="alert" className="text-error">
            {state.error}
          </p>
        )}
        {state?.ok && <p role="status" className="text-on-surface-variant">Nome salvo.</p>}
        <Button type="submit" variant="tonal" disabled={pending}>
          Salvar nome
        </Button>
      </form>

      <Button variant="text" className="mt-8 w-full text-error" onClick={() => setConfirm(true)}>
        Remover da viagem
      </Button>
      <Sheet open={confirm} onClose={() => setConfirm(false)} title={`Remover ${firstName}?`}>
        <p className="text-on-surface-variant">A pessoa sai do ranking e todos os avistamentos dela são apagados.</p>
        {removeError && (
          <p role="alert" className="mt-3 text-error">
            {removeError}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="text" onClick={() => setConfirm(false)}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            disabled={removing}
            onClick={() =>
              start(async () => {
                const res = await removeParticipant(participantId);
                if (res?.error) setRemoveError(res.error);
              })
            }
          >
            Remover
          </Button>
        </div>
      </Sheet>
    </>
  );
}
