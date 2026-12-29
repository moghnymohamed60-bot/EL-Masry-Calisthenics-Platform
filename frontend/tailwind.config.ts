import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          black: "#05070B",
          navy: "#07101E",
          royal: "#0A2246",
          card: "#0B1322",
          blue: "#088EFF",
          accent: "#2BA3FF",
          grey: "#E6ECF5",
          "grey-mid": "#CBD5E1",
          "grey-dark": "#64748B",
          white: "#FFFFFF",
          glow: "rgba(8, 142, 255, 0.42)",
        },
        blue: {
          50: "#EBF6FF",
          100: "#D1EBFF",
          200: "#A6D8FF",
          300: "#6BBFFF",
          400: "#2BA3FF",
          500: "#088EFF",
          600: "#006FD6",
          700: "#005BB5",
          800: "#063F80",
          900: "#0A2246",
          950: "#07101E",
        },
      },
      fontFamily: {
        display: ["var(--font-bebas)", "var(--font-cairo)", "sans-serif"],
        sans: ["var(--font-inter)", "var(--font-cairo)", "sans-serif"],
        arabic: ["var(--font-cairo)", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 30px rgba(8, 142, 255, 0.45)",
        "glow-lg": "0 0 55px rgba(43, 163, 255, 0.55)",
        "card-light": "0 20px 45px -15px rgba(5, 7, 11, 0.16), 0 0 1px 1px rgba(8, 142, 255, 0.14)",
        "card-dark": "0 24px 50px -12px rgba(0, 0, 0, 0.8), 0 0 1px 1px rgba(8, 142, 255, 0.22)",
      },
    },
  },
  plugins: [],
};

export default config;
