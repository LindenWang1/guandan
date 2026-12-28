// Keeps every function simple enough to read in one pass: no function may have
// a cyclomatic complexity above 10. `pnpm lint` runs this check, and so does CI.
export default [
  {
    ignores: [
      "node_modules/",
      "dist/server/",
      "demo/",
      "_site/",
      ".wrangler/",
      "site/",
    ],
  },
  {
    files: ["**/*.js", "**/*.mjs"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module" },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: { complexity: ["error", 10] },
  },
];
