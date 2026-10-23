/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["DM Sans", "system-ui", "sans-serif"],
        display: ["Fraunces", "Georgia", "serif"],
      },
      colors: {
        ink: {
          50: "#f6f5f3",
          100: "#ebe8e4",
          200: "#d5d0c8",
          300: "#b8b0a4",
          400: "#968b7c",
          500: "#7a6f62",
          600: "#635a4f",
          700: "#514a42",
          800: "#443f39",
          900: "#3b3732",
          950: "#1f1d1a",
        },
        sage: {
          50: "#f3f6f4",
          100: "#e2ebe5",
          200: "#c5d7cb",
          300: "#9dbaa8",
          400: "#739a84",
          500: "#527d66",
          600: "#3f6452",
          700: "#345143",
          800: "#2c4238",
          900: "#263730",
        },
        coral: {
          400: "#e8927a",
          500: "#dc6f52",
          600: "#c8553a",
        },
      },
      boxShadow: {
        soft: "0 4px 24px -4px rgba(31, 29, 26, 0.08)",
        card: "0 1px 0 rgba(31, 29, 26, 0.06), 0 8px 32px -8px rgba(31, 29, 26, 0.12)",
      },
    },
  },
  plugins: [],
};
