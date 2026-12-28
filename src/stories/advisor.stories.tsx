import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AnswerView } from "@/components/advisor/answer";
import { CheckSteps } from "@/components/advisor/steps";
import { BlendBottle } from "@/components/blend-bottle";
import { BlendBuilder } from "@/components/blend-builder";
import type { Catalog } from "@/core/catalog";
import { almond, arabic, jojoba, suggestion, summary, teaTree, warning } from "./fixtures";

const meta: Meta = { title: "Advisor and blends" };
export default meta;
type Story = StoryObj;

const catalog: Catalog = {
  currency: "MAD",
  rounding: 5,
  blending_fee: 15,
  essential_oil_limit_percent: 2,
  formats: {
    "classic-30": { label: "30 ml bottle", volume_ml: 30, packaging: 12 },
    "pipette-30": { label: "30 ml with pipette", volume_ml: 30, packaging: 18 },
    "classic-50": { label: "50 ml bottle", volume_ml: 50, packaging: 15 },
    "jar-30": { label: "30 ml jar", volume_ml: 30, packaging: 14 },
    "dropper-10": { label: "10 ml with dropper insert", volume_ml: 10, packaging: 12 },
  },
  products: [almond, jojoba, teaTree],
};

export const Waiting: Story = { render: () => <CheckSteps steps={[]} busy={false} /> };
export const Checking: Story = {
  render: () => <CheckSteps busy steps={[{ id: "found", headings: ["Tea tree essential oil"] }]} />,
};
export const Refused: Story = {
  render: () => (
    <CheckSteps
      busy={false}
      steps={[
        { id: "found", headings: ["Tea tree essential oil"] },
        { id: "precaution", situations: ["pregnancy"], lines: [warning.precautions[0]!.text] },
        {
          id: "catalogue",
          kept: [],
          removed: ["Tea Tree"],
          missing: [],
        },
        { id: "answer" },
      ]}
    />
  ),
};
export const Warning: Story = { render: () => <AnswerView answer={warning} products={[]} /> };
export const Suggestion: Story = {
  render: () => <AnswerView answer={suggestion} products={[summary]} />,
};
export const RightToLeft: Story = {
  render: () => <AnswerView answer={arabic} products={[{ ...summary, name: almond.name.ar }]} />,
};
export const EmptyBottle: Story = {
  render: () => <BlendBottle className="h-96" name="" parts={[]} total={50} />,
};
export const FullBottle: Story = {
  render: () => (
    <BlendBottle
      className="h-96"
      name="Soft Mornings"
      total={50}
      parts={[
        { id: "sweet-almond", name: "Sweet Almond", ml: 20 },
        { id: "jojoba", name: "Jojoba", ml: 30 },
      ]}
    />
  ),
};
export const EmptyBuilder: Story = {
  render: () => (
    <BlendBuilder catalog={catalog} start={{ name: "My blend", format: "classic-50", parts: [] }} />
  ),
};
export const BuilderAtTheLimit: Story = {
  render: () => (
    <BlendBuilder
      catalog={catalog}
      start={{
        name: "Clear Scalp",
        format: "classic-50",
        parts: [
          { productId: "jojoba", ml: 49.5 },
          { productId: "tea-tree", ml: 0.4 },
        ],
      }}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole("slider", { name: "Tea Tree essential oil" }).focus();
    await userEvent.keyboard("{End}");
  },
};
