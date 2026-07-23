import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0E141B",
        panel: "#161F29",
        line: "#2C3A47",
        ink: "#E8E4DA",
        muted: "#8A96A3",
        brass: "#E0A82E",
        pos: "#5BA8A0",
        neg: "#C4633F",
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'IBM Plex Sans'", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
