import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        panel: "#111417",
        panelAlt: "#171b1f",
        border: "#262b30",
        buy: "#26b876",
        sell: "#e5484d",
        accent: "#d9a441",
      },
    },
  },
  plugins: [],
};

export default config;
