import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: {
          DEFAULT: "#FAF6EE",
          card: "#FFFDF9",
          linen: "#EFE9DC",
          border: "#DDD4C4",
        },
        ink: {
          DEFAULT: "#171715",
          muted: "#4A4842",
        },
        safe: {
          DEFAULT: "#14532D",
          bg: "#ECFDF3",
          border: "#86EFAC",
          action: "#166534",
        },
        scam: {
          DEFAULT: "#991B1B",
          bg: "#FEF2F2",
          border: "#FCA5A5",
          action: "#B91C1C",
        },
        caution: {
          DEFAULT: "#92400E",
          bg: "#FFFBEB",
          border: "#FCD34D",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-atkinson)",
          "var(--font-devanagari)",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      boxShadow: {
        soft: "0 4px 16px rgba(23, 23, 21, 0.06)",
        elevated: "0 8px 28px rgba(23, 23, 21, 0.10)",
      },
    },
  },
  plugins: [],
};

export default config;
