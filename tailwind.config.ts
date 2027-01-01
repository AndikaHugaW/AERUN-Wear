import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        surface: "#F1F1F1",
        ink: "#111111",
      },
      fontFamily: {
        display: ["var(--font-display)", "Arial", "Helvetica", "sans-serif"],
        pavelt: ["var(--font-pavelt)", "Arial", "Helvetica", "sans-serif"],
        sans: ["var(--font-satoshi)", "Arial", "Helvetica", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;

