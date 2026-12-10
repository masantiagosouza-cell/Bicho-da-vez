"use client";

import { useState, useTransition } from "react";
import { setTripStatus } from "../../actions";
import { Button } from "@/components/ui";
import { Sheet } from "@/components/sheet";

export function TripStatusButton({ tripId, status }: { tripId: number; status: "aberta" | "encerrada" }) {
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
          : "Reabrindo, os participantes voltam a poder marcar e você pode editar os mergulhos."}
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
