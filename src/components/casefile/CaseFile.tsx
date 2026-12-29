"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useFinanceStore } from "@/store/finance";
import { Pinned, StringToPhoto } from "./Pinned";
import { Sheet } from "./Sheet";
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
  addEventListener("hashchange", changed);
  return () => removeEventListener("hashchange", changed);
}

export function CaseFile() {
  const hash = useSyncExternalStore(subscribe, () => location.hash.slice(1), () => "");
  const [id, name] = sheets.find(([sheet]) => sheet === hash) ?? sheets[0];
  const storageError = useFinanceStore((state) => state.storageError);

  // Saved entries must be loaded whichever sheet is opened first, or the next one added would overwrite them.
  useEffect(() => useFinanceStore.getState().hydrate(), []);

  return (
    <div className={styles.desk}>
      <div className={styles.folder}>
        <div className={styles.flap}>
          <p>Case file 0095</p>
          <p>Who killed my salary?</p>
          <p className={styles.hand}>Closed. We know who.</p>
          <Pinned />
        </div>
        <div className={styles.stack}>
          {storageError && <p role="status" className={styles.warning}>Browser storage is unavailable. Changes may be lost on reload.</p>}
          {id === "summary" ? <Summary /> : (
            <Sheet key={id} title={name}>
              <p>This sheet has not been filed yet.</p>
            </Sheet>
          )}
        </div>
        {id === "summary" && <StringToPhoto />}
        <nav aria-label="Case file sheets" className={styles.tabs}>
          {sheets.map(([sheet, label]) => (
            // Plain anchors: the browser keeps the history, and the sheet starts from the top.
            <a key={sheet} href={`#${sheet}`} aria-current={sheet === id ? "page" : undefined}
              onClick={() => scrollTo({ top: 0, behavior: "instant" })}>{label}</a>
          ))}
        </nav>
      </div>
    </div>
  );
}
