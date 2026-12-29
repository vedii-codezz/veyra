"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useFinanceStore } from "@/store/finance";
import { Pinned, StringToPhoto } from "./Pinned";
import { Evidence } from "./Evidence";
import { Suspects } from "./Suspects";
import { Timeline } from "./Timeline";
import { Summary } from "./Summary";
import styles from "./casefile.module.css";

const sheets = [
  ["summary", "Case summary"],
  ["evidence", "Evidence"],
  ["suspects", "Suspects"],
  ["timeline", "Timeline"],
];

// The sheets are links within one page (#evidence), not routes: Back between them then loads nothing.
// As routes, quick Back presses after a reload could leave a sheet on screen at "/".
function subscribe(changed: () => void) {
  const moved = () => {
    // A plain anchor's history entry lacks Next's state, so jumping to it from the story would leave the story on screen.
    // Next's patched replaceState fills that in.
    if (!history.state) history.replaceState(null, "");
    changed();
  };
  addEventListener("hashchange", moved);
  return () => removeEventListener("hashchange", moved);
}

export function CaseFile() {
  const hash = useSyncExternalStore(subscribe, () => location.hash.slice(1), () => "");
  const id = (sheets.find(([sheet]) => sheet === hash) ?? sheets[0])[0];
  // A chosen tab moves focus to its sheet; arriving or going Back does not.
  const stack = useRef<HTMLDivElement>(null);
  const chosen = useRef(false);
  const focusSheet = () => stack.current!.querySelector("h1")!.focus({ preventScroll: true });
  useEffect(() => {
    if (!chosen.current) return;
    chosen.current = false;
    focusSheet();
  }, [id]);
  const storageError = useFinanceStore((state) => state.storageError);

  // Saved entries must be loaded whichever sheet is opened first, or the next one added would overwrite them.
  useEffect(() => useFinanceStore.getState().hydrate(), []);

  return (
    <div className={styles.desk}>
      <div className={`${styles.folder} ${id === "summary" ? "" : styles.long}`}>
        <div className={styles.flap}>
          <p>Case file 0095</p>
          <p>Who killed my salary?</p>
          <p className={styles.hand}>Closed. We know who.</p>
          <Pinned />
        </div>
        <div className={styles.stack} ref={stack}>
          {storageError && <p role="status" className={styles.warning}>Browser storage is unavailable. Changes may be lost on reload.</p>}
          {id === "evidence" ? <Evidence /> : id === "suspects" ? <Suspects /> : id === "timeline" ? <Timeline /> : <Summary />}
        </div>
        {id === "summary" && <StringToPhoto />}
        <nav aria-label="Case file sheets" className={styles.tabs}>
          {sheets.map(([sheet, label]) => (
            // Plain anchors: the browser keeps the history, and the sheet starts from the top.
            <a key={sheet} href={`#${sheet}`} aria-current={sheet === id ? "page" : undefined}
              onClick={(event) => {
                scrollTo({ top: 0, behavior: "instant" });
                if (sheet === id) {
                  event.preventDefault();
                  focusSheet();
                } else chosen.current = true;
              }}>{label}</a>
          ))}
        </nav>
      </div>
    </div>
  );
}
