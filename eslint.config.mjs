import next from "eslint-config-next";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "coverage/**",
      "storybook-static/**",
      "renders/**",
      "dist/**",
      "test-results/**",
      "reports/**",
      "drizzle/**",
      ".mission/**",
      ".claude/**",
      "next-env.d.ts",
      ".stryker-tmp/**",
    ],
  },
  ...next,
  ...tseslint.configs.strict,
  {
    rules: {
      "@typescript-eslint/no-non-null-assertion": "off",
      "no-console": ["error", { allow: ["info", "warn", "error"] }],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react-icons*", "@heroicons/*", "@phosphor-icons/*", "@tabler/*"],
              message: "Use lucide-react: the interface has one icon set.",
            },
          ],
        },
      ],
    },
  },
);
