import type { Preview } from "@storybook/nextjs-vite";
import { CartProvider } from "../src/components/cart";
import "../src/app/globals.css";

const preview: Preview = {
  parameters: { nextjs: { appDirectory: true }, a11y: { test: "error" } },
  decorators: [
    (Story) => (
      <CartProvider>
        <main className="max-w-3xl p-8">
          <Story />
        </main>
      </CartProvider>
    ),
  ],
};
export default preview;
