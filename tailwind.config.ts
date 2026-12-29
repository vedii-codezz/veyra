import type { Config } from "tailwindcss";

// Tailwind supplies the base reset and the root layout's few classes. Pages are styled in CSS modules.
const config: Config = {
  content: ["./src/app/**/*.tsx"],
  theme: {
    extend: {
      colors: { background: "var(--bg)", foreground: "var(--text)" },
    },
  },
};

export default config;
