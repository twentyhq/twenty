import { ConditionalAvailabilityFilterBuilder } from '@/conditional-availability/filter-builder/components/ConditionalAvailabilityFilterBuilder';
import { convertConditionalAvailabilityFilterOrGroupToNode } from '@/conditional-availability/filter-builder/filters-to-nodes/utils/convertConditionalAvailabilityFilterOrGroupToNode';
import { convertConditionalAvailabilityNodeToFilterGroup } from '@/conditional-availability/filter-builder/nodes-to-filters/utils/convertConditionalAvailabilityNodeToFilterGroup';
import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { type ConditionalAvailabilityFilterGroup } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterGroup';
import { createEmptyConditionalAvailabilityFilterGroup } from '@/conditional-availability/filter-builder/utils/createEmptyConditionalAvailabilityFilterGroup';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[5]};
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledEmptyState = styled.div`
  align-items: flex-start;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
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
  shouldStartWithEmptyRule?: boolean;
  readonly?: boolean;
};

export const ConditionalAvailabilityVisibilitySettings = ({
  instanceId,
  conditionalAvailability,
  filterFields,
  onConditionalAvailabilityChange,
  shouldStartWithEmptyRule = false,
  readonly = false,
}: ConditionalAvailabilityVisibilitySettingsProps) => {
  const { t } = useLingui();

  const [defaultFilterGroup, setDefaultFilterGroup] =
    useState<ConditionalAvailabilityFilterGroup | null>(() => {
      if (isDefined(conditionalAvailability)) {
        return convertConditionalAvailabilityNodeToFilterGroup({
          node: conditionalAvailability,
          filterFields,
        });
      }

      const filterGroupWithEmptyRule =
        createEmptyConditionalAvailabilityFilterGroup();

      return shouldStartWithEmptyRule && !readonly
        ? filterGroupWithEmptyRule
        : { ...filterGroupWithEmptyRule, children: [] };
    });

  const handleRemoveRule = () => {
    setDefaultFilterGroup({
      ...createEmptyConditionalAvailabilityFilterGroup(),
      children: [],
    });
    onConditionalAvailabilityChange(null);
  };

  const handleFilterSettingsUpdate = (
    filterSettings: ConditionalAvailabilityFilterGroup,
  ) => {
    onConditionalAvailabilityChange(
      isNonEmptyArray(filterSettings.children)
        ? convertConditionalAvailabilityFilterOrGroupToNode({
            filterOrGroup: filterSettings,
          })
        : null,
    );
  };

  if (!isDefined(defaultFilterGroup)) {
    return (
      <StyledContainer>
        <StyledEmptyState>
          <StyledText>{t`This rule cannot be edited here.`}</StyledText>
          {!readonly && (
            <Button
              size="sm"
              variant="outline"
              color="neutral"
              startIcon={<IconTrash />}
              onClick={handleRemoveRule}
            >{t`Remove rule`}</Button>
          )}
        </StyledEmptyState>
      </StyledContainer>
    );
  }

  if (readonly && !isDefined(conditionalAvailability)) {
    return (
      <StyledContainer>
        <StyledText>{t`Visible to everyone`}</StyledText>
      </StyledContainer>
    );
  }

  return (
    <StyledContainer>
      <ConditionalAvailabilityFilterBuilder
        instanceId={instanceId}
        filterFields={filterFields}
        defaultValue={defaultFilterGroup}
        readonly={readonly}
        onFilterSettingsUpdate={handleFilterSettingsUpdate}
      />
    </StyledContainer>
  );
};
