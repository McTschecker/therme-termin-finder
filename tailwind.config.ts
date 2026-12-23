import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        stone: {
          50: "#FCFBF8",
          100: "#F6F3EC",
          200: "#ECE6DA",
          300: "#DDD4C3",
          400: "#B8AD99",
          500: "#8F8575",
          600: "#6B6458",
          700: "#4F4940",
          800: "#35312B",
          900: "#211E1A",
        },
        mineral: {
          50: "#EFF7F5",
          100: "#D7ECE7",
          200: "#B0DAD1",
          300: "#7DC0B3",
          400: "#4A9E90",
          500: "#2D8072",
          600: "#1E6459",
          700: "#185047",
          800: "#153E38",
          950: "#0D2421",
        },
        copper: {
          50: "#FBF3EE",
          100: "#F5E1D5",
          200: "#EAC2AC",
          300: "#DF9F7D",
          400: "#D1865E",
          500: "#BA643E",
          600: "#9E4F2D",
          700: "#7E3E23",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(21, 51, 46, 0.04), 0 8px 24px -12px rgba(21, 51, 46, 0.12)",
        card: "0 1px 3px rgba(21, 51, 46, 0.05), 0 12px 32px -16px rgba(21, 51, 46, 0.14)",
      },
    },
  },
  plugins: [],
};

export default config;
