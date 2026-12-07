import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        netflix: {
          red: "#E50914",
          dark: "#0B0B0F",
          surface: "#14141B",
          card: "#1C1C26",
          border: "#2A2A38"
        }
      }
    }
  },
  plugins: []
};

export default config;
