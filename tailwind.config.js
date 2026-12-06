import plugin from "tailwindcss/plugin";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        slate: {
          50: "#faf9f6",
          100: "#f5f3ee",
          200: "#e2ddd5",
          300: "#c7c1b8",
          400: "#918a80",
          500: "#767067",
          600: "#4a453f",
          700: "#302d29",
          800: "#22201d",
          900: "#181715",
          950: "#121110",
        },
      },
    },
  },
  plugins: [
    plugin(function ({ addVariant }) {
      addVariant("light", "html.light &");
    }),
  ],
};
