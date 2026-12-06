import { ConditionalAvailabilityFilterBuilder } from '@/conditional-availability/filter-builder/components/ConditionalAvailabilityFilterBuilder';
import { convertConditionalAvailabilityFilterOrGroupToNode } from '@/conditional-availability/filter-builder/filters-to-nodes/utils/convertConditionalAvailabilityFilterOrGroupToNode';
import { convertConditionalAvailabilityNodeToFilterGroup } from '@/conditional-availability/filter-builder/nodes-to-filters/utils/convertConditionalAvailabilityNodeToFilterGroup';
import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { type ConditionalAvailabilityFilterGroup } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterGroup';
import { createEmptyConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/utils/createEmptyConditionalAvailabilityFilter';
import { Select } from '@/ui/input/components/Select';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { IconEye, IconEyeX } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import { v4 } from 'uuid';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[5]};
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledText = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
`;

type ConditionalAvailabilityVisibilitySettingsProps = {
  instanceId: string;
  conditionalAvailability: ConditionalEvaluationNode | null | undefined;
  filterFields: ConditionalAvailabilityFilterField[];
  onConditionalAvailabilityChange: (
    conditionalAvailability: ConditionalEvaluationNode | null,
  ) => void;
};

export const ConditionalAvailabilityVisibilitySettings = ({
  instanceId,
  conditionalAvailability,
  filterFields,
  onConditionalAvailabilityChange,
}: ConditionalAvailabilityVisibilitySettingsProps) => {
  const { t } = useLingui();

  const [defaultFilterGroup, setDefaultFilterGroup] =
    useState<ConditionalAvailabilityFilterGroup | null>(() =>
      isDefined(conditionalAvailability)
        ? convertConditionalAvailabilityNodeToFilterGroup({
            node: conditionalAvailability,
            filterFields,
          })
        : null,
    );

  const visibility =
    isDefined(defaultFilterGroup) || isDefined(conditionalAvailability)
      ? 'CUSTOM_RULE'
      : 'EVERYONE';

  const handleVisibilityChange = (
    nextVisibility: 'EVERYONE' | 'CUSTOM_RULE',
  ) => {
    if (nextVisibility === 'EVERYONE') {
      setDefaultFilterGroup(null);
      onConditionalAvailabilityChange(null);

      return;
    }

    setDefaultFilterGroup({
      type: 'filterGroup',
      id: v4(),
      logicalOperator: doNotTranslate('AND'),
      children: [
        createEmptyConditionalAvailabilityFilter({ variable: 'currentRole' }),
      ],
    });
  };

  const handleFilterSettingsUpdate = (
    filterSettings: ConditionalAvailabilityFilterGroup,
  ) => {
    onConditionalAvailabilityChange(
      convertConditionalAvailabilityFilterOrGroupToNode({
        filterOrGroup: filterSettings,
      }),
    );
  };

  return (
    <StyledContainer>
      <Select
        dropdownId={`visibility-${instanceId}`}
        options={[
          { value: 'EVERYONE', label: t`Everyone`, Icon: IconEye },
          { value: 'CUSTOM_RULE', label: t`Custom rule`, Icon: IconEyeX },
        ]}
        value={visibility}
        onChange={handleVisibilityChange}
        fullWidth
      />
      {isDefined(defaultFilterGroup) && (
        <ConditionalAvailabilityFilterBuilder
          instanceId={instanceId}
          filterFields={filterFields}
          defaultValue={defaultFilterGroup}
          onFilterSettingsUpdate={handleFilterSettingsUpdate}
        />
      )}
      {visibility === 'CUSTOM_RULE' && !isDefined(defaultFilterGroup) && (
        <StyledText>{t`This rule cannot be edited here. Select Everyone to remove it.`}</StyledText>
      )}
    </StyledContainer>
  );
};
