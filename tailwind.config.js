/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      screens: {
        '1650': '1650px',
        'h-1000': { max: '1000px' },
      },
      fontFamily: {
  sans: ["var(--font-montserrat)"],  
  montserrat: ["var(--font-montserrat)"],
},
    },
  },
  plugins: [],
};
