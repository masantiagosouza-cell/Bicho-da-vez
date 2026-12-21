"use client";

import { useEffect, useRef } from "react";

/** Folha inferior M3 sobre <dialog>: foco preso, Esc fecha, toque fora fecha. */
export function Sheet({
  open,
  onClose,
  title,
  titleExtra,
  children,
  labelledBy = "sheet-title",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  titleExtra?: React.ReactNode;
  children: React.ReactNode;
  labelledBy?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={labelledBy}
      // Só o fechamento deste <dialog>: no React, o "close" de um diálogo aberto
      // dentro dele (ex.: a foto em tela cheia) também chega aqui.
      onClose={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="flex max-h-[88dvh] flex-col px-6 pb-6 pt-3">
        <div className="mx-auto mb-4 h-1 w-8 rounded-full bg-outline-variant" aria-hidden="true" />
        <div className="mb-2 flex items-center gap-3">
          <h2 id={labelledBy} className="text-2xl font-normal">
            {title}
          </h2>
          {titleExtra}
        </div>
        {children}
      </div>
    </dialog>
  );
}
