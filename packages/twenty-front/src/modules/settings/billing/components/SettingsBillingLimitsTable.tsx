import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { SettingsPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { ProgressRing } from 'twenty-ui/primitives/feedback';
import { SearchInput } from 'twenty-ui/components/input';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

import { SettingsBillingLimitSpenderCell } from '@/settings/billing/components/SettingsBillingLimitSpenderCell';
import { SettingsBillingLimitsFilterDropdown } from '@/settings/billing/components/SettingsBillingLimitsFilterDropdown';
import { SettingsBillingLimitAmount } from '@/settings/billing/components/internal/SettingsBillingLimitAmount';
import { useBillingEntitlementPlanLabel } from '@/settings/billing/hooks/useBillingEntitlementPlanLabel';
import { useUsageLimitRows } from '@/settings/billing/hooks/useUsageLimitRows';
import { type UsageLimitRow } from '@/settings/billing/types/UsageLimitRow';
import { type UsageQuotaWithConsumption } from '@/settings/billing/types/UsageQuotaWithConsumption';
import { filterUsageLimitRows } from '@/settings/billing/utils/filterUsageLimitRows';
import { getUsageLimitRingColor } from '@/settings/billing/utils/getUsageLimitRingColor';
import { SettingsEmptyPlaceholder } from '@/settings/components/SettingsEmptyPlaceholder';
import { SettingsNameCellSecondaryLabel } from '@/settings/components/SettingsNameCellSecondaryLabel';
import { SettingsTableListSection } from '@/settings/components/SettingsTableListSection';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import {
  BillingEntitlementKey,
  type UsageResourceType,
} from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

const GRID_AUTO_COLUMNS = '1.2fr 1fr 120px 96px';

const StyledCell = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

const StyledName = styled.span`
  color: ${themeCssVariables.font.color.primary};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledNameContainer = styled.div`
  align-items: center;
  display: flex;
  flex: 1;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledNameIcon = styled.div`
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex-shrink: 0;
`;

const StyledUsed = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: flex-end;
`;

const StyledEmptyValue = styled.span`
  color: ${themeCssVariables.font.color.light};
`;

const StyledToolbar = styled.div`
  padding-bottom: ${themeCssVariables.spacing[2]};
`;

const StyledTooltipRows = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledTooltipRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

const NameCell = ({ item }: { item: UsageLimitRow }) => {
  const { t } = useLingui();
  const theme = useTheme();
  const usageLimitPlanLabel = useBillingEntitlementPlanLabel(
    BillingEntitlementKey.USAGE_LIMIT,
  );

  const deactivatedAnchorId = `usage-limit-deactivated-${item.id}`;

  return (
    <StyledCell>
      <StyledNameIcon>
        <item.NameIcon
          size={theme.icon.size.md}
          stroke={theme.icon.stroke.sm}
        />
      </StyledNameIcon>
      <StyledNameContainer>
        <StyledName>{item.name}</StyledName>
        {!item.isEnforced && (
          <Tooltip
            content={t`Limits on members, API keys and apps require the ${usageLimitPlanLabel} plan.`}
            side="top"
            delay={TooltipDelay.shortDelay}
            positionMethod="fixed"
          >
            <SettingsNameCellSecondaryLabel id={deactivatedAnchorId}>
              {t`Deactivated`}
            </SettingsNameCellSecondaryLabel>
          </Tooltip>
        )}
      </StyledNameContainer>
    </StyledCell>
  );
};

const UsedCell = ({ item }: { item: UsageLimitRow }) => {
  const { t } = useLingui();

  const anchorId = `usage-limit-ring-${item.id}`;

  return (
    <Tooltip
      side="top"
      delay={TooltipDelay.shortDelay}
      positionMethod="fixed"
      content={
        <StyledTooltipRows>
          {isDefined(item.consumedText) && (
            <StyledTooltipRow>
              {t`Used`}
              <SettingsBillingLimitAmount
                text={item.consumedText}
                unit={item.unit}
              />
            </StyledTooltipRow>
          )}
          <StyledTooltipRow>
            {t`Limit`}
            <SettingsBillingLimitAmount
              text={item.limitText}
              unit={item.unit}
            />
          </StyledTooltipRow>
        </StyledTooltipRows>
      }
    >
      <StyledUsed id={anchorId}>
        {isDefined(item.consumedPercentage) ? (
          <ProgressRing
            value={item.consumedPercentage}
            size="sm"
            aria-label={t`${item.name} used by ${item.spenderName}`}
            barColor={getUsageLimitRingColor({
              consumedPercentage: item.consumedPercentage,
              isExhausted: item.isExhausted,
            })}
          >
            {`${item.consumedPercentage}%`}
          </ProgressRing>
        ) : (
          <StyledEmptyValue>—</StyledEmptyValue>
        )}
      </StyledUsed>
    </Tooltip>
  );
};

type SettingsBillingLimitsTableProps = {
  quotas: UsageQuotaWithConsumption[];
};

export const SettingsBillingLimitsTable = ({
  quotas,
}: SettingsBillingLimitsTableProps) => {
  const { t } = useLingui();
  const navigate = useNavigateSettings();

  const [searchText, setSearchText] = useState('');
  const [resourceType, setResourceType] = useState<UsageResourceType | null>(
    null,
  );
  const [spenderType, setSpenderType] = useState<string | null>(null);

  const rows = useUsageLimitRows(quotas);

  const resourceTypes = [
    ...new Set(
      rows
        .map((row) => row.resourceType)
        .filter((candidate): candidate is UsageResourceType =>
          isDefined(candidate),
        ),
    ),
  ];

  const spenderTypes = [...new Set(rows.map((row) => row.spenderType))];

  const filteredRows = filterUsageLimitRows({
    rows,
    searchText,
    resourceType,
    spenderType,
  });

  return (
    <>
      <SettingsTableListSection<UsageLimitRow>
        title={t`Limits`}
        description={t`Caps on what your workspace can spend and who they apply to`}
        toolbar={
          <StyledToolbar>
            <SearchInput
              placeholder={t`Search a limit`}
              value={searchText}
              onValueChange={setSearchText}
              actions={
                <SettingsBillingLimitsFilterDropdown
                  resourceTypes={resourceTypes}
                  spenderTypes={spenderTypes}
                  selectedResourceType={resourceType}
                  selectedSpenderType={spenderType}
                  onSelectResourceType={setResourceType}
                  onSelectSpenderType={setSpenderType}
                />
              }
            />
          </StyledToolbar>
        }
        items={filteredRows}
        columns={[
          { label: t`Usage`, Cell: NameCell },
          {
            label: t`Applies to`,
            Cell: ({ item }) => <SettingsBillingLimitSpenderCell row={item} />,
          },
          {
            label: t`Period`,
            align: 'right',
            Cell: ({ item }) => <>{item.periodName}</>,
          },
          { label: t`Used`, align: 'right', Cell: UsedCell },
        ]}
        gridAutoColumns={GRID_AUTO_COLUMNS}
        showRowChevron
        onRowClick={(row) =>
          navigate(SettingsPath.BillingLimitEdit, { usageLimitId: row.id })
        }
      />
      {filteredRows.length === 0 && (
        <SettingsEmptyPlaceholder>
          {t`No limit matches your search.`}
        </SettingsEmptyPlaceholder>
      )}
    </>
  );
};
