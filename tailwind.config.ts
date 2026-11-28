import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // 60-35-5 Balance: Off-White (#F8FAFC) + Cobalt (#003BB5) / Navy (#0A2540) + Chartreuse Spark (#E4F65B)
        paper: {
          DEFAULT: "#F8FAFC",
          card: "#FFFFFF",
          linen: "#F1F5F9",
          sky: "#EFF6FF",
          sage: "#ECFDF5",
          border: "#E2E8F0",
        },
        ink: {
          DEFAULT: "#0A2540",
          muted: "#475569",
        },
        cobalt: {
          DEFAULT: "#003BB5",
          hover: "#002E91",
          soft: "#EFF6FF",
          border: "#BFDBFE",
        },
        limeSpark: {
          DEFAULT: "#E4F65B",
          soft: "#F4FBA8",
          border: "#D2E344",
        },
        safe: {
          DEFAULT: "#1E5E42",
          bg: "#ECFDF5",
          border: "#A7F3D0",
          action: "#184E36",
        },
        scam: {
          DEFAULT: "#C93616",
          bg: "#FEF2F2",
          border: "#FECACA",
          action: "#B02C10",
        },
        caution: {
          DEFAULT: "#A86910",
          bg: "#FFFBEB",
          border: "#FDE68A",
        },
      },
      fontFamily: {
        serif: ["var(--font-fraunces)", "Georgia", "Cambria", "serif"],
        sans: [
          "var(--font-jakarta)",
          "var(--font-devanagari)",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      boxShadow: {
        soft: "0 2px 10px rgba(10, 37, 64, 0.04)",
        elevated: "0 12px 30px rgba(10, 37, 64, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
