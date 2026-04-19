import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#17202a",
        mist: "#f4f6f7",
        steel: "#657786",
        accent: "#0f766e",
        accentDark: "#134e4a",
        warning: "#b45309",
        danger: "#b91c1c"
      },
      boxShadow: {
        card: "0 18px 40px rgba(15, 23, 42, 0.08)"
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "sans-serif"]
      }
    }
  },
  plugins: []
};

export default config;
