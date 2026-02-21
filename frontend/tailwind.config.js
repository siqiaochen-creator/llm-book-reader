/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'DM Sans'", "system-ui", "sans-serif"],
      },
      colors: {
        surface: {
          800: "#27272a",
          900: "#18181b",
          950: "#0f0f11",
        },
      },
    },
  },
  plugins: [],
};
