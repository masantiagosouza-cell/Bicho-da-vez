"use client";

import { startTransition, useActionState, useRef, useState, useTransition } from "react";
import type { Category, Creature, CreatureGroup } from "@/db/schema";
import { CATEGORIES, GROUPS, GROUP_HINT, GROUP_LABEL } from "@/lib/game";
import { resizeImage } from "@/lib/resize-image";
import { deleteCreature, saveCreature } from "@/app/master/actions";
import { BackLink, Button, CategoryChip, Page, Stars, cx } from "@/components/ui";
import { TextField } from "@/components/text-field";
import { Sheet } from "@/components/sheet";
import { photoUrl } from "@/components/creature-photo";
import { Camera } from "@/components/icons";

const PHOTO_BG: Record<Category, string> = {
  comum: "bg-comum-photo",
  possivel: "bg-possivel-photo",
  rara: "bg-rara-photo",
};

export function CreatureForm({ creature, usage }: { creature: Creature | null; usage: number }) {
  const [state, formAction, pending] = useActionState(saveCreature, undefined);
  const [category, setCategory] = useState<Category>(creature?.category ?? "comum");
  // Controlados: o formulário é limpo depois da ação, as escolhas não podem voltar sozinhas.
  const [group, setGroup] = useState<CreatureGroup>(creature?.group ?? "peixe");
  const [photo, setPhoto] = useState<{ blob: Blob; width: number; height: number } | null>(null);
  const [preview, setPreview] = useState<string | null>(creature?.hasPhoto ? photoUrl(creature) : null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setProcessing(true);
    try {
      const resized = await resizeImage(file);
      const url = URL.createObjectURL(resized.blob);
      setPhoto(resized);
      setPreview((prev) => {
        if (prev?.startsWith("blob:")) URL.revokeObjectURL(prev);
        return url;
      });
      setRemovePhoto(false);
    } catch {
      setPhotoError("Não foi possível ler esta foto. Tente outra (JPEG ou PNG).");
    } finally {
      setProcessing(false);
      e.target.value = "";
    }
  }

  return (
    <Page>
      <BackLink href="/master/catalogo" label="Catálogo" />
      <h1 className="mt-2 text-3xl">{creature ? "Editar criatura" : "Nova criatura"}</h1>

      <form
        className="mt-6 flex flex-col gap-6"
        onSubmit={(e) => {
          // Envio manual: o React não limpa os campos se o servidor devolver erro.
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          if (photo) {
            fd.set("photo", new File([photo.blob], "foto.jpg", { type: "image/jpeg" }));
            fd.set("photoWidth", String(photo.width));
            fd.set("photoHeight", String(photo.height));
          }
          if (removePhoto) fd.set("removePhoto", "true");
          startTransition(() => formAction(fd));
        }}
      >
        {creature && <input type="hidden" name="id" value={creature.id} />}

        <div>
          <div
            className={cx(
              "relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-3xl",
              PHOTO_BG[category],
            )}
          >
            {preview && !removePhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Prévia da foto" className="size-full object-cover" />
            ) : (
              <span className="text-on-surface-variant">{processing ? "Processando foto…" : "Sem foto"}</span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/*" className="sr-only" id="photo-input" onChange={onFile} />
            <Button type="button" variant="tonal" onClick={() => fileRef.current?.click()} disabled={processing}>
              <Camera size={20} />
              {preview && !removePhoto ? "Trocar foto" : "Enviar foto"}
            </Button>
            {preview && !removePhoto && (
              <Button
                type="button"
                variant="text"
                onClick={() => {
                  setPhoto(null);
                  setRemovePhoto(true);
                }}
              >
                Remover foto
              </Button>
            )}
          </div>
          {photoError && (
            <p role="alert" className="mt-2 text-sm text-error">
              {photoError}
            </p>
          )}
        </div>

        <TextField label="Nome comum" name="commonName" defaultValue={creature?.commonName} required maxLength={40} />
        <TextField
          label="Nome científico (opcional)"
          name="scientificName"
          defaultValue={creature?.scientificName ?? ""}
          maxLength={80}
          className="[&_input]:italic"
        />

        <fieldset>
          <legend className="mb-2 px-1 text-sm font-medium text-on-surface-variant">Categoria</legend>
          <div className="grid grid-cols-3 gap-2">
            {CATEGORIES.map((cat) => (
              <label
                key={cat}
                className={cx(
                  "flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border p-2",
                  "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-primary",
                  category === cat ? "border-2 border-primary bg-primary/5" : "border-outline-variant",
                )}
              >
                <input
                  type="radio"
                  name="category"
                  value={cat}
                  checked={category === cat}
                  onChange={() => setCategory(cat)}
                  className="sr-only"
                />
                <CategoryChip category={cat} />
                <Stars category={cat} size={16} />
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 px-1 text-sm font-medium text-on-surface-variant">Tipo de animal</legend>
          <div className="grid grid-cols-2 gap-2">
            {GROUPS.map((g) => (
              <label
                key={g}
                className={cx(
                  "flex min-h-16 cursor-pointer flex-col justify-center rounded-2xl border px-3 py-2",
                  "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-primary",
                  group === g ? "border-2 border-primary bg-primary/5" : "border-outline-variant",
                )}
              >
                <input
                  type="radio"
                  name="group"
                  value={g}
                  checked={group === g}
                  onChange={() => setGroup(g)}
                  className="sr-only"
                />
                <span className="font-medium leading-tight">{GROUP_LABEL[g]}</span>
                <span className="text-sm leading-snug text-on-surface-variant">{GROUP_HINT[g]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <TextField
          label="Sobre o bicho"
          name="tip"
          defaultValue={creature?.tip ?? ""}
          maxLength={220}
          multiline
          hint="2 ou 3 frases que aparecem ao tocar na foto da carta, no app: como ele é e onde procurar."
        />

        <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-2xl bg-surface-container px-4 py-3">
          <span>
            <span className="block font-medium">Ativa</span>
            <span className="text-sm text-on-surface-variant">Desativada, some da escolha de cartas e da lista de bichos das próximas marcações.</span>
          </span>
          <input type="hidden" name="active" value="false" />
          <input
            type="checkbox"
            name="active"
            value="true"
            defaultChecked={creature?.active ?? true}
            className="size-6 accent-primary"
          />
        </label>

        {state?.error && (
          <p role="alert" className="rounded-2xl bg-rara-bg px-4 py-3 text-rara-fg">
            {state.error}
          </p>
        )}

        <Button type="submit" disabled={pending || processing}>
          {pending ? "Salvando…" : "Salvar"}
        </Button>
      </form>

      {creature && <DeleteCreature id={creature.id} name={creature.commonName} usage={usage} />}
    </Page>
  );
}

function DeleteCreature({ id, name, usage }: { id: number; name: string; usage: number }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (usage > 0) {
    return (
      <p className="mt-8 text-center text-sm text-on-surface-variant">
        Já foi usada em viagens: não pode ser excluída, só desativada.
      </p>
    );
  }
  return (
    <>
      <Button variant="text" className="mt-6 w-full text-error" onClick={() => setOpen(true)}>
        Excluir criatura
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`Excluir ${name}?`}>
        <p className="text-on-surface-variant">A criatura e a foto saem do catálogo. Não dá para desfazer.</p>
        {error && (
          <p role="alert" className="mt-3 text-error">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="text" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await deleteCreature(id);
                if (res?.error) setError(res.error);
              })
            }
          >
            Excluir
          </Button>
        </div>
      </Sheet>
    </>
  );
}
