import styles from "./casefile.module.css";

// One sheet of the file. It mounts afresh on each tab, which is what makes it slide out.
export function Sheet({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className={styles.sheet}>
      <header className={styles.head}>
        <p>Case file 0095 · August 2026</p>
        <h1 tabIndex={-1}>{title}</h1>
      </header>
      {children}
    </article>
  );
}
