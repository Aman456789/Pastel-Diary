import globals from "globals";
export default [
  { ignores: ["**/dist/**", "**/coverage/**"] },
  {
    files: ["**/*.{jsx,js,mjs}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.node, ...globals.browser },
    },
    rules: {
      "no-undef": "error",
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "no-fallthrough": "error",
      "no-eval": "error",
      "no-new-func": "error",
      "no-implied-eval": "error",
      "no-script-url": "error",
      "no-restricted-properties": [
        "error",
        ...[
          "innerHTML",
          "outerHTML",
          "insertAdjacentHTML",
          "dangerouslySetInnerHTML",
        ].map((property) => ({ property })),
      ],
      "no-restricted-syntax": [
        "error",
        "JSXAttribute[name.name='dangerouslySetInnerHTML']",
        "Property[key.name='dangerouslySetInnerHTML']",
        "CallExpression[callee.name='Function']",
        "CallExpression[callee.object.name='document'][callee.property.name='write']",
      ],
    },
  },
  {
    files: [
      "frontend/src/**/*.{js,jsx}",
      "shared/*.js",
      "shared/schemas/**/*.js",
      "shared/test/corpus.js",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "**/backend/**",
            "node:*",
            "mongoose",
            "express",
            "socket.io",
            "pino",
          ],
        },
      ],
    },
  },
  {
    files: ["backend/src/**/*.js"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["**/frontend/**", "**/test/**", "react", "react-dom"] },
      ],
    },
  },
  {
    files: ["backend/src/realtime/**/*.js"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "**/frontend/**",
            "**/test/**",
            "**/models/**",
            "mongoose",
            "express",
            "socket.io",
            "mongodb",
          ],
        },
      ],
    },
  },
];
