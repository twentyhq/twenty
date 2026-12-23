import { styled } from '@linaria/react';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { SettingsBillingPlanComparisonTableRow } from '@/settings/billing/components/internal/SettingsBillingPlanComparisonTableRow';
import { buildBillingPlanComparisonRows } from '@/settings/billing/utils/buildBillingPlanComparisonRows';
import { BillingPlanKey } from '~/generated-metadata/graphql';

const THREE_PLAN_PACKAGING_FEATURE_LABELS = [
  'Call Recorder',
  'LinkedIn messaging',
  'Index management',
];

const StyledGrid = styled.div<{ columnCount: number }>`
  display: grid;
  grid-template-columns: ${({ columnCount }) =>
    `repeat(${columnCount}, minmax(0, 1fr))`};
`;

const ComparisonRows = ({ planKeys }: { planKeys: BillingPlanKey[] }) => (
  <StyledGrid columnCount={planKeys.length + 1}>
    {buildBillingPlanComparisonRows({
      applicationRows: undefined,
      displayedPlanKeys: planKeys,
    }).map((row, rowIndex) => (
      <SettingsBillingPlanComparisonTableRow
        hasTopBorder={rowIndex > 0}
        key={rowIndex}
        planKeys={planKeys}
        row={row}
      />
    ))}
  </StyledGrid>
);

const meta = {
  title: 'Modules/Settings/Billing/SettingsBillingPlanComparisonTableRow',
  component: ComparisonRows,
  decorators: [ComponentDecorator],
  parameters: { container: { width: 694 } },
} satisfies Meta<typeof ComparisonRows>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BeforeThreePlansOnSale: Story = {
  args: { planKeys: [BillingPlanKey.PRO_V2, BillingPlanKey.ORGANIZATION_V2] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Workspace credits')).toBeVisible();
    for (const featureLabel of THREE_PLAN_PACKAGING_FEATURE_LABELS) {
      await expect(canvas.queryByText(featureLabel)).not.toBeInTheDocument();
    }
  },
};

export const ThreePlansOnSale: Story = {
  args: {
    planKeys: [
      BillingPlanKey.PRO_V2,
      BillingPlanKey.ORGANIZATION_V3,
      BillingPlanKey.ENTERPRISE_V2,
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    for (const featureLabel of THREE_PLAN_PACKAGING_FEATURE_LABELS) {
      await expect(await canvas.findByText(featureLabel)).toBeVisible();
    }
    await expect(canvas.getByText('≈ 200 AI tasks/week')).toBeVisible();
    await expect(canvas.getByText('2 credits/user/month')).toBeVisible();
    await expect(canvas.getByText('10 free hours/user/month')).toBeVisible();
    await expect(canvas.getByText('20 free hours/user/month')).toBeVisible();
  },
};
