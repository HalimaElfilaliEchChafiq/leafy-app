import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AddToCart } from "@/components/add-to-cart";
import { ProductBuy } from "@/components/product-buy";
import { ProductCard } from "@/components/product-card";
import { PhonePreview } from "@/components/phone-preview";
import { Quantity } from "@/components/quantity";
import { RecommendationCard } from "@/components/recommendation";
import { Button, ButtonLink, CheckStrip } from "@/components/ui";
import { almondInStore, summary, variants } from "./fixtures";

const meta: Meta = { title: "Store" };
export default meta;
type Story = StoryObj;

const line = {
  kind: "product",
  productId: "sweet-almond",
  format: "classic-30",
  quantity: 1,
} as const;

export const Buttons: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Button>Add to cart</Button>
      <Button tone="gold">Find your oil</Button>
      <Button tone="line">Start again</Button>
      <Button disabled>Out of stock</Button>
      <ButtonLink href="/shop">See all oils</ButtonLink>
    </div>
  ),
};
export const Precaution: Story = {
  render: () => (
    <CheckStrip title="For tea tree essential oil">Never use it pure on the skin.</CheckStrip>
  ),
};
export const QuantityAtTheMinimum: Story = {
  render: () => <Quantity value={1} label="Argan oil" onChange={() => undefined} />,
};
export const QuantityAtTheMaximum: Story = {
  render: () => <Quantity value={10} label="Argan oil" onChange={() => undefined} />,
};
export const AddToTheCart: Story = { render: () => <AddToCart line={line} className="max-w-64" /> };
export const AddedToTheCart: Story = {
  render: () => <AddToCart line={line} className="max-w-64" />,
  play: async ({ canvas, userEvent }) => userEvent.click(canvas.getByRole("button")),
};
export const Card: Story = {
  render: () => (
    <div className="max-w-60">
      <ProductCard product={almondInStore} />
    </div>
  ),
};
export const CardOutOfStock: Story = {
  render: () => (
    <div className="max-w-60">
      <ProductCard
        product={{ ...almondInStore, variants: variants.map((v) => ({ ...v, stock: 0 })) }}
      />
    </div>
  ),
};
export const Buy: Story = {
  render: () => (
    <ProductBuy
      id="sweet-almond"
      name="Sweet Almond oil"
      variants={variants}
      delivery="Free delivery in Fès and Meknès."
    >
      <h1 className="text-2xl">Sweet Almond oil</h1>
    </ProductBuy>
  ),
};
export const Recommendation: Story = {
  render: () => (
    <RecommendationCard
      product={summary}
      reason="Soothes tight and dry skin"
      source={{ href: "/guide/en/sweet-almond", label: "our guide" }}
    />
  ),
};
export const RecommendationWithPrecaution: Story = {
  render: () => (
    <RecommendationCard
      product={{ ...summary, inStock: false }}
      reason="Soothes tight and dry skin"
      source={{ href: "/guide/en/sweet-almond", label: "our guide" }}
      notes={["May not be suitable for people allergic to nuts (almonds)."]}
    />
  ),
};
export const WhatsAppMessage: Story = {
  render: () => (
    <PhonePreview
      message={
        "Hello LEAFY, I would like to confirm order L-1026.\n\n1 x Argan oil, 30 ml bottle: 90 MAD"
      }
    />
  ),
};
