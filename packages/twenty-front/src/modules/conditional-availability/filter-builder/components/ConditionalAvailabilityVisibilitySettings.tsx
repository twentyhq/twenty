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
import { IconPlus, IconTrash } from 'twenty-ui/icon';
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

      return shouldStartWithEmptyRule && !readonly
        ? createEmptyConditionalAvailabilityFilterGroup()
        : null;
    });

  const handleAddRule = () => {
    setDefaultFilterGroup(createEmptyConditionalAvailabilityFilterGroup());
  };

  const handleRemoveRule = () => {
    setDefaultFilterGroup(null);
    onConditionalAvailabilityChange(null);
  };

  const handleFilterSettingsUpdate = (
    filterSettings: ConditionalAvailabilityFilterGroup,
  ) => {
    if (!isNonEmptyArray(filterSettings.children)) {
      handleRemoveRule();

      return;
    }

    onConditionalAvailabilityChange(
      convertConditionalAvailabilityFilterOrGroupToNode({
        filterOrGroup: filterSettings,
      }),
    );
  };

  if (isDefined(defaultFilterGroup)) {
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
  }

  if (isDefined(conditionalAvailability)) {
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

  return (
    <StyledContainer>
      <StyledEmptyState>
        <StyledText>{t`Visible to everyone`}</StyledText>
        {!readonly && (
          <Button
            size="sm"
            variant="outline"
            color="neutral"
            startIcon={<IconPlus />}
            onClick={handleAddRule}
          >{t`Add rule`}</Button>
        )}
      </StyledEmptyState>
    </StyledContainer>
  );
};
