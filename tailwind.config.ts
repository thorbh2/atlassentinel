import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#071013",
        surface: "#101A1F",
        panel: "#162329",
        text: "#EAF2F1",
        muted: "#8FA3A0",
        primary: "#2DD4BF",
        warning: "#F59E0B",
        danger: "#EF4444",
        safe: "#22C55E",
        line: "#284048",
      },
      fontFamily: {
        sans: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
        mono: ["ui-monospace", "Cascadia Code", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      borderRadius: { DEFAULT: "6px", md: "6px", lg: "8px" },
      boxShadow: { panel: "0 1px 0 0 rgba(255,255,255,0.02) inset, 0 2px 8px rgba(0,0,0,0.4)", pop: "0 14px 40px -14px rgba(0,0,0,0.7)" },
      keyframes: { fadeUp: { from: { opacity: "0", transform: "translateY(5px)" }, to: { opacity: "1", transform: "translateY(0)" } }, pulse2: { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.4" } } },
      animation: { fadeUp: "fadeUp 0.25s ease-out", pulse2: "pulse2 1.6s ease-in-out infinite" },
    },
  },
  plugins: [],
};
export default config;
