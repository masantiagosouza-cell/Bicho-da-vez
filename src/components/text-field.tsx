import { useId } from "react";
import { cx } from "./ui";

/** Campo de texto M3 (contorno), com rótulo real e mensagem de erro. */
export function TextField({
  label,
  error,
  hint,
  className,
  multiline,
  trailing,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  multiline?: boolean;
  /** Botão dentro do campo, à direita (ex.: mostrar senha). */
  trailing?: React.ReactNode;
}) {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  const fieldClass = cx(
    "w-full rounded-xl border bg-surface-card px-4 py-3.5 text-lg text-on-surface",
    "outline-none focus:border-2 focus:px-[15px] focus:py-[13px]",
    error ? "border-error focus:border-error" : "border-outline focus:border-primary",
  );
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="px-1 text-sm font-medium text-on-surface-variant">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={cx(fieldClass, "min-h-20 resize-y focus:px-[15px]")}
          {...(rest as unknown as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : (
        <div className="relative">
          <input
            id={id}
            aria-invalid={!!error}
            aria-describedby={describedBy}
            className={cx(fieldClass, !!trailing && "pr-14 focus:pr-[55px]")}
            {...rest}
          />
          {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
        </div>
      )}
      {error ? (
        <p id={`${id}-err`} role="alert" className="px-1 text-sm text-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="px-1 text-sm text-on-surface-variant">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
