"use client";

import { useState, useTransition } from "react";
import { deleteTrip, setTripStatus } from "../../actions";
import { Button } from "@/components/ui";
import { Sheet } from "@/components/sheet";

export function TripStatusButton({
  tripId,
  status,
  hasDives,
}: {
  tripId: number;
  status: "aberta" | "encerrada";
  /** Modo por mergulho: reabrir também libera a edição dos mergulhos. */
  hasDives: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const closing = status === "aberta";

  const run = () =>
    start(async () => {
      await setTripStatus(tripId, closing ? "encerrada" : "aberta");
      setConfirming(false);
    });

  return (
    <>
      <Button variant={closing ? "danger" : "outlined"} className="w-full" onClick={() => setConfirming(true)}>
        {closing ? "Encerrar viagem" : "Reabrir viagem"}
      </Button>
      <p className="mt-3 text-center text-sm text-on-surface-variant">
        {closing
          ? "Ao encerrar, o ranking congela e ninguém mais edita. Você pode reabrir depois."
          : hasDives
            ? "Reabrindo, os participantes voltam a poder marcar e você pode editar os mergulhos."
            : "Reabrindo, os participantes voltam a poder marcar."}
      </p>
      <Sheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title={closing ? "Encerrar a viagem?" : "Reabrir a viagem?"}
      >
        <p className="text-on-surface-variant">
          {closing
            ? "O ranking final aparece para todos e as marcações ficam travadas."
            : "O ranking volta a mudar até você encerrar de novo."}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="text" onClick={() => setConfirming(false)}>
            Cancelar
          </Button>
          <Button variant={closing ? "danger" : "filled"} onClick={run} disabled={pending}>
            {closing ? "Encerrar" : "Reabrir"}
          </Button>
        </div>
      </Sheet>
    </>
  );
}

export function DeleteTripButton({ tripId, name }: { tripId: number; name: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant="text" className="mt-4 w-full text-error" onClick={() => setOpen(true)}>
        Excluir viagem
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Excluir a viagem?">
        <p className="text-on-surface-variant">
          “{name}” some com todos os mergulhos, participantes e pontos. Não dá para desfazer.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="text" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button variant="danger" disabled={pending} onClick={() => start(() => deleteTrip(tripId))}>
            Excluir
          </Button>
        </div>
      </Sheet>
    </>
  );
}
