/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        netflix: {
          red: "#E50914",
          black: "#141414",
          darkgray: "#181818",
          gray: "#2F2F2F",
        },
      },
      zIndex: {
        9999: "9999",
      },
    },
  },
  plugins: [],
};
