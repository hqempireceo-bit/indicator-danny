import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        panel: "#12151c",
        panel2: "#181c26",
        border: "#262b38",
        accent: "#3b82f6",
      },
    },
  },
  plugins: [],
};

export default config;
