import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#F5F3EE",
          900: "#FAF9F6",
          800: "#EAE6DD",
          700: "#D6D1C7",
        },
        cyan: {
          400: "#00D5F2",
          500: "#00B8D4",
        },
        electric: {
          500: "#2563EB",
          600: "#1D4ED8",
        },
        neuro: {
          white: "#0B0E14",
          muted: "#475569",
          orange: "#D96B27",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "Fira Code",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      boxShadow: {
        "cyan-subtle": "4px 4px 0px #0B0E14",
        "blue-subtle": "4px 4px 0px #0B0E14",
      },
    },
  },
  plugins: [],
};

export default config;
