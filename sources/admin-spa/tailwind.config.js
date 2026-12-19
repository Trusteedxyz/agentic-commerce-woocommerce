/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{tsx,ts,jsx,js}",
    "!./src/**/__tests__/**",
    "!./src/**/*.test.*",
    "!./src/test/**",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
