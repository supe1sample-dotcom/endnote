import { useLayoutEffect, useRef, type ReactNode } from "react";
export function Dialog({
  children,
  close,
  title,
}: {
  children: ReactNode;
  close: () => void;
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!;
    d.showModal();
    if (title === "Gallery")
      d.querySelector<HTMLElement>("[tabindex]")?.focus();
    return () => {
      d.close();
      if (title === "Navigation")
        document.querySelector<HTMLButtonElement>(".hamb")?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <button aria-label="Close" className="close" onClick={close}>
          ×
        </button>
        {children}
      </article>
    </dialog>
  );
}
