import { isDefined } from 'twenty-shared/utils';
import { AnimatedFormattedNumber } from '@/settings/billing/components/internal/AnimatedFormattedNumber';
import { SettingsBillingPlanComparisonTableRow } from '@/settings/billing/components/internal/SettingsBillingPlanComparisonTableRow';
import { BILLING_PLAN_LABELS } from '@/settings/billing/constants/BillingPlanLabels';
import { type SettingsBillingComparedPlan } from '@/settings/billing/types/SettingsBillingComparedPlan';
import {
  type SettingsBillingPlanInterval,
  type SettingsBillingPlanPrices,
} from '@/settings/billing/types/SettingsBillingPlanComparison';
import { buildBillingPlanApplicationRows } from '@/settings/billing/utils/buildBillingPlanApplicationRows';
import { buildBillingPlanComparisonRows } from '@/settings/billing/utils/buildBillingPlanComparisonRows';
import { getCurrencyPrefix } from '@/localization/utils/getCurrencyPrefix';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from 'twenty-ui/components/input';
import { Button } from 'twenty-ui/primitives/input';
import { Tag } from 'twenty-ui/primitives/data-display';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { MOBILE_VIEWPORT, themeCssVariables } from 'twenty-ui/theme';
import { useIsMobile } from 'twenty-ui/utilities';
import {
  type BillingPlanApplicationPricesQuery,
  SubscriptionInterval,
} from '~/generated-metadata/graphql';

type SettingsBillingPlanComparisonTableProps = {
  billingInterval: SettingsBillingPlanInterval;
  comparedPlans: SettingsBillingComparedPlan[];
  onBillingIntervalChange: (
    billingInterval: SettingsBillingPlanInterval,
  ) => void;
  planApplicationPrices?: BillingPlanApplicationPricesQuery['billingPlanApplicationPrices'];
  planPrices: SettingsBillingPlanPrices;
};

type ComparisonGridLayout = { isCompact: boolean; planCount: number };

const STICKY_HEADER_TOP_OFFSET = themeCssVariables.spacing[6];

const COMPACT_LAYOUT_MIN_PLAN_COUNT = 3;

const getComparisonGridColumns = (columnCount: number) =>
  `repeat(${columnCount}, minmax(0, 1fr))`;

const getComparisonGridColumnsWithLabel = ({
  isCompact,
  planCount,
}: ComparisonGridLayout) =>
  isCompact
    ? `minmax(min-content, 1fr) ${getComparisonGridColumns(planCount)}`
    : getComparisonGridColumns(planCount + 1);

const StyledContentContainer = styled.div`
  max-width: 694px;
  width: 100%;
`;

const StyledStickyHeaderContainer = styled.div`
  background: ${themeCssVariables.background.primary};
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  margin-top: calc(${STICKY_HEADER_TOP_OFFSET} * -1);
  padding-top: ${STICKY_HEADER_TOP_OFFSET};
  position: sticky;
  top: 0;
  width: 100%;
  z-index: 2;

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    margin-top: 0;
    padding-top: 0;
    position: static;
  }
`;

const StyledMobilePlanNamesGrid = styled.div<{ planCount: number }>`
  display: none;

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    background: ${themeCssVariables.background.primary};
    border-bottom: 1px solid ${themeCssVariables.border.color.medium};
    display: grid;
    grid-template-columns: ${({ planCount }) =>
      getComparisonGridColumns(planCount)};
    position: sticky;
    top: 0;
    z-index: 2;
  }
`;

const StyledComparisonTable = styled.div<ComparisonGridLayout>`
  display: grid;
  grid-template-columns: ${({ isCompact, planCount }) =>
    getComparisonGridColumnsWithLabel({ isCompact, planCount })};
  row-gap: ${themeCssVariables.spacing[2]};
  width: 100%;

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const StyledComparisonHeaderGrid = styled.div`
  background: ${themeCssVariables.border.color.medium};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.md};
  box-sizing: border-box;
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  overflow: clip;
  row-gap: 1px;
  width: 100%;
`;

const StyledComparisonBodyGrid = styled.div<ComparisonGridLayout>`
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  overflow: clip;
  overflow-wrap: ${({ isCompact }) => (isCompact ? 'anywhere' : 'normal')};
  width: 100%;

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    grid-template-columns: ${({ planCount }) =>
      getComparisonGridColumns(planCount)};
    overflow-wrap: normal;
  }
`;

const StyledHeaderCell = styled.div<{ isCompact: boolean }>`
  align-items: flex-start;
  background: ${themeCssVariables.background.secondary};
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[5]};
  justify-content: space-between;
  min-height: 104px;
  min-width: 0;
  overflow: clip;
  padding: ${themeCssVariables.spacing[4]}
    ${({ isCompact }) =>
      isCompact ? themeCssVariables.spacing[2] : themeCssVariables.spacing[4]};

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    gap: ${themeCssVariables.spacing[4]};
    min-height: auto;
    padding: ${themeCssVariables.spacing[4]};
  }
`;

const StyledHeaderText = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
  min-width: 0;
  width: 100%;
`;

const StyledPlanTitle = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex-wrap: wrap;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  line-height: 1.4;
  min-height: 20px;
  width: 100%;
`;

const StyledMobilePlanName = styled(StyledPlanTitle)`
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledPlanName = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledComparisonTitle = styled(StyledPlanTitle)`
  color: ${themeCssVariables.font.color.secondary};
  font-weight: ${themeCssVariables.font.weight.regular};
`;

const StyledPlanSubtitle = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.regular};
  line-height: 1.6;
`;

const StyledPriceLine = styled.div`
  align-items: baseline;
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledPrice = styled.span`
  font-size: ${themeCssVariables.font.size.lg};
  font-weight: ${themeCssVariables.font.weight.medium};
  line-height: 1.2;
`;

const StyledPriceSuffix = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.regular};
  line-height: 1.4;
`;

const StyledActionSlot = styled.div<{ isCompact: boolean }>`
  max-width: ${({ isCompact }) => (isCompact ? '100%' : 'none')};
  min-width: 0;

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    width: 100%;

    > * {
      width: 100%;
    }
  }
`;

export const SettingsBillingPlanComparisonTable = ({
  billingInterval,
  comparedPlans,
  onBillingIntervalChange,
  planApplicationPrices,
  planPrices,
}: SettingsBillingPlanComparisonTableProps) => {
  const { t } = useLingui();
  const { formatNumber } = useNumberFormat();

  const formatAnimatedPrice = (value: number) =>
    formatNumber(Math.max(0, value));

  const displayedPlanKeys = comparedPlans.map(({ planKey }) => planKey);

  const comparisonRows = buildBillingPlanComparisonRows({
    applicationRows: isDefined(planApplicationPrices)
      ? buildBillingPlanApplicationRows({
          displayedPlanKeys,
          formatAmount: ({ amountCents, currency }) =>
            `${getCurrencyPrefix(currency)}${formatNumber(amountCents / 100, {
              decimals: 2,
              minimumDecimals: amountCents % 100 === 0 ? 0 : 2,
            })}`,
          planApplicationPrices,
        })
      : undefined,
    displayedPlanKeys,
  });

  const isMobile = useIsMobile();
  const isCompact = comparedPlans.length >= COMPACT_LAYOUT_MIN_PLAN_COUNT;
  const hasActionIcons = !isCompact || isMobile;

  const getPlanTitle = ({
    isLegacy,
    planKey,
  }: Pick<SettingsBillingComparedPlan, 'isLegacy' | 'planKey'>) => (
    <>
      <StyledPlanName>{t(BILLING_PLAN_LABELS[planKey])}</StyledPlanName>
      {isLegacy && (
        <Tooltip
          content={t`Early plan - You keep this price as long as you stay on it. It can't be picked again after you switch.`}
        >
          <Tag color="purple" truncate={false}>{t`Early`}</Tag>
        </Tooltip>
      )}
    </>
  );

  const billingIntervalOptions = [
    {
      label: t`Annual`,
      value: SubscriptionInterval.Year,
    },
    {
      label: t`Monthly`,
      value: SubscriptionInterval.Month,
    },
  ] satisfies SegmentedControlOption<SettingsBillingPlanInterval>[];

  return (
    <StyledContentContainer>
      <StyledComparisonTable
        isCompact={isCompact}
        planCount={comparedPlans.length}
      >
        <StyledStickyHeaderContainer>
          <StyledComparisonHeaderGrid>
            <StyledHeaderCell isCompact={isCompact}>
              <StyledHeaderText>
                <StyledComparisonTitle>{t`Compare plans`}</StyledComparisonTitle>
                <StyledPlanSubtitle>
                  {billingInterval === SubscriptionInterval.Year
                    ? t`Save 25% when billed annually`
                    : t`Billed monthly`}
                </StyledPlanSubtitle>
              </StyledHeaderText>
              <SegmentedControl
                aria-label={t`Billing period`}
                itemWidth="content"
                onValueChange={onBillingIntervalChange}
                options={billingIntervalOptions}
                value={billingInterval}
              />
            </StyledHeaderCell>

            {comparedPlans.map(({ action, isLegacy, planKey }) => {
              const price = planPrices[planKey][billingInterval];

              return (
                <StyledHeaderCell isCompact={isCompact} key={planKey}>
                  <StyledHeaderText>
                    <StyledPlanTitle>
                      {getPlanTitle({ isLegacy, planKey })}
                    </StyledPlanTitle>
                    <StyledPriceLine>
                      <StyledPrice>
                        $
                        <AnimatedFormattedNumber
                          value={price}
                          formatValue={formatAnimatedPrice}
                        />
                      </StyledPrice>
                      <StyledPriceSuffix>{t`/user per month`}</StyledPriceSuffix>
                    </StyledPriceLine>
                  </StyledHeaderText>
                  <StyledActionSlot isCompact={isCompact}>
                    <Button
                      startIcon={
                        isDefined(action.Icon) && hasActionIcons ? (
                          <action.Icon />
                        ) : undefined
                      }
                      size="sm"
                      disabled={action.disabled}
                      loading={action.isLoading}
                      onClick={action.onClick}
                      variant={action.variant}
                      color={action.color}
                    >
                      {action.title}
                    </Button>
                  </StyledActionSlot>
                </StyledHeaderCell>
              );
            })}
          </StyledComparisonHeaderGrid>
        </StyledStickyHeaderContainer>

        <StyledMobilePlanNamesGrid aria-hidden planCount={comparedPlans.length}>
          {comparedPlans.map(({ isLegacy, planKey }) => (
            <StyledMobilePlanName key={planKey}>
              {getPlanTitle({ isLegacy, planKey })}
            </StyledMobilePlanName>
          ))}
        </StyledMobilePlanNamesGrid>

        <StyledComparisonBodyGrid
          isCompact={isCompact}
          planCount={comparedPlans.length}
        >
          {comparisonRows.map((row, rowIndex) => (
            <SettingsBillingPlanComparisonTableRow
              key={row.type === 'application' ? row.key : `row-${rowIndex}`}
              hasTopBorder={rowIndex > 0}
              isCompact={isCompact}
              planKeys={displayedPlanKeys}
              row={row}
            />
          ))}
        </StyledComparisonBodyGrid>
      </StyledComparisonTable>
    </StyledContentContainer>
  );
};
