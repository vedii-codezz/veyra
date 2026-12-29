import { useEffect, useRef } from "react";
import styles from "./casefile.module.css";

// The browser's own dialog: it traps focus, closes on Escape and gives focus back.
export function Modal({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-label={label} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <h2>{label}</h2>
      {children}
    </dialog>
  );
}
