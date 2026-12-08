/** @type {import("prettier").Config} */
const config = {
  printWidth: 160,
  trailingComma: "none",
  plugins: ["prettier-plugin-tailwindcss"],
  tailwindStylesheet: "./src/app/globals.css",
  tailwindFunctions: ["cva", "cn", "clsx"]
};

export default config;
