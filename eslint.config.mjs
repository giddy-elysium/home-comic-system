import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

// @next/next/no-html-link-for-pages misses static App Router routes (vercel/next.js#97557).
// Remove this once that fix ships.
const internalHref = String.raw`/^\/(?!\/|api\/)/`;
const internalLinkMessage = "Use <Link /> from next/link for links within the app, not <a>.";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: `JSXOpeningElement[name.name='a'] > JSXAttribute[name.name='href'] > Literal[value=${internalHref}]`,
          message: internalLinkMessage
        },
        {
          selector: `JSXOpeningElement[name.name='a'] > JSXAttribute[name.name='href'] > JSXExpressionContainer > Literal[value=${internalHref}]`,
          message: internalLinkMessage
        },
        {
          selector: `JSXOpeningElement[name.name='a'] > JSXAttribute[name.name='href'] > JSXExpressionContainer > TemplateLiteral > TemplateElement:first-child[value.raw=${internalHref}]`,
          message: internalLinkMessage
        }
      ]
    }
  },
  prettier,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"])
]);
