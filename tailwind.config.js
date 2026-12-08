import colors from "tailwindcss/colors";
import plugin from "tailwindcss/plugin";

const indigo = Object.fromEntries(
  Object.entries(colors.indigo).map(([shade, hex]) => {
    const rgb = hex.slice(1).match(/.{2}/g).map(channel => parseInt(channel, 16));
    return [shade, `rgb(var(--indigo-${shade}, ${rgb.join(" ")}) / <alpha-value>)`];
  })
);

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        indigo,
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
