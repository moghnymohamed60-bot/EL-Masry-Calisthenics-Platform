import React, { useEffect, useRef } from "react";

/**
 * A native modal dialog: the browser keeps focus inside, closes on Escape and
 * returns focus to the button that opened it.
 */
export function Modal({
  label,
  onClose,
  className = "max-w-2xl",
  keepOnBackdropClick = false,
  children,
}: {
  label: string;
  onClose: () => void;
  className?: string;
  /** For forms, where a stray click would lose what was typed. */
  keepOnBackdropClick?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        // Closing a nested file picker also fires "cancel", which bubbles up to here.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !keepOnBackdropClick) onClose();
      }}
      className={`m-auto w-[calc(100%-1.5rem)] max-h-[94dvh] overflow-y-auto overscroll-contain rounded-3xl bg-transparent p-0 text-inherit backdrop:bg-brand-black/85 backdrop:backdrop-blur-md ${className}`}
    >
      {children}
    </dialog>
  );
}
