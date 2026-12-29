"use client";

import { useEffect, useRef, useSyncExternalStore, type MouseEvent } from "react";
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
  addEventListener("hashchange", changed);
  addEventListener("popstate", changed);
  return () => {
    removeEventListener("hashchange", changed);
    removeEventListener("popstate", changed);
  };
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

  // Every "#sheet" link comes through here. pushState, unlike a plain anchor, records the entry as Next's own:
  // without that, Back reloads the page or, from the story, changes the address and leaves the story on screen.
  function choose(event: MouseEvent) {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const sheet = link.hash.slice(1);
    scrollTo({ top: 0, behavior: "instant" });
    if (sheet === id) return focusSheet();
    chosen.current = true;
    history.pushState(null, "", link.hash);
    dispatchEvent(new HashChangeEvent("hashchange"));
  }

  return (
    <div className={styles.desk} onClick={choose}>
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
            <a key={sheet} href={`#${sheet}`} aria-current={sheet === id ? "page" : undefined}>{label}</a>
          ))}
        </nav>
      </div>
    </div>
  );
}
