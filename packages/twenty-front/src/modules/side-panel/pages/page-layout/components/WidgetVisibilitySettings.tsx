import { ConditionalAvailabilityFilterBuilder } from '@/conditional-availability/filter-builder/components/ConditionalAvailabilityFilterBuilder';
import { convertConditionalAvailabilityFilterOrGroupToNode } from '@/conditional-availability/filter-builder/filters-to-nodes/utils/convertConditionalAvailabilityFilterOrGroupToNode';
import { useConditionalAvailabilityFilterFields } from '@/conditional-availability/filter-builder/hooks/useConditionalAvailabilityFilterFields';
import { convertConditionalAvailabilityNodeToFilterGroup } from '@/conditional-availability/filter-builder/nodes-to-filters/utils/convertConditionalAvailabilityNodeToFilterGroup';
import { type ConditionalAvailabilityFilterGroup } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterGroup';
import { createEmptyConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/utils/createEmptyConditionalAvailabilityFilter';
import { useUpdatePageLayoutTab } from '@/page-layout/hooks/useUpdatePageLayoutTab';
import { useUpdatePageLayoutWidget } from '@/page-layout/hooks/useUpdatePageLayoutWidget';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { getWidgetConditionalAvailabilityUpdate } from '@/side-panel/pages/page-layout/utils/getWidgetConditionalAvailabilityUpdate';
import { Select } from '@/ui/input/components/Select';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import {
  type ConditionalEvaluationMetadataName,
  type ConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { doNotTranslate } from 'twenty-shared/i18n';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';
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

type WidgetVisibilitySettingsProps = {
  pageLayoutId: string;
  target:
    | Pick<PageLayoutTab, 'id' | 'conditionalAvailability'>
    | Pick<PageLayoutWidget, 'id' | 'conditionalAvailability'>;
  metadataName: Extract<
    ConditionalEvaluationMetadataName,
    'pageLayoutTab' | 'pageLayoutWidget'
  >;
};

export const WidgetVisibilitySettings = ({
  pageLayoutId,
  target,
  metadataName,
}: WidgetVisibilitySettingsProps) => {
  const { t } = useLingui();
  const { updatePageLayoutTab } = useUpdatePageLayoutTab(pageLayoutId);
  const { updatePageLayoutWidget } = useUpdatePageLayoutWidget(pageLayoutId);
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );
  const filterFields = useConditionalAvailabilityFilterFields({
    objectMetadataId: pageLayoutDraft.objectMetadataId,
  });

  const [defaultFilterGroup, setDefaultFilterGroup] =
    useState<ConditionalAvailabilityFilterGroup | null>(() =>
      isDefined(target.conditionalAvailability)
        ? convertConditionalAvailabilityNodeToFilterGroup({
            node: target.conditionalAvailability,
            filterFields,
          })
        : null,
    );

  const widgetVisibility =
    isDefined(defaultFilterGroup) || isDefined(target.conditionalAvailability)
      ? 'CUSTOM_RULE'
      : 'EVERYONE';

  const updateConditionalAvailability = (
    conditionalAvailability: ConditionalEvaluationNode | null,
  ) => {
    switch (metadataName) {
      case 'pageLayoutTab':
        updatePageLayoutTab(target.id, { conditionalAvailability });
        return;
      case 'pageLayoutWidget':
        updatePageLayoutWidget(
          target.id,
          getWidgetConditionalAvailabilityUpdate({ conditionalAvailability }),
        );
        return;
      default:
        assertUnreachable(metadataName);
    }
  };

  const handleWidgetVisibilityChange = (
    nextWidgetVisibility: 'EVERYONE' | 'CUSTOM_RULE',
  ) => {
    if (nextWidgetVisibility === 'EVERYONE') {
      setDefaultFilterGroup(null);
      updateConditionalAvailability(null);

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
    updateConditionalAvailability(
      convertConditionalAvailabilityFilterOrGroupToNode({
        filterOrGroup: filterSettings,
      }),
    );
  };

  return (
    <StyledContainer>
      <Select
        dropdownId={`widget-visibility-${target.id}`}
        options={[
          { value: 'EVERYONE', label: t`Everyone`, Icon: IconEye },
          { value: 'CUSTOM_RULE', label: t`Custom rule`, Icon: IconEyeX },
        ]}
        value={widgetVisibility}
        onChange={handleWidgetVisibilityChange}
        fullWidth
      />
      {isDefined(defaultFilterGroup) && (
        <ConditionalAvailabilityFilterBuilder
          instanceId={target.id}
          filterFields={filterFields}
          defaultValue={defaultFilterGroup}
          onFilterSettingsUpdate={handleFilterSettingsUpdate}
        />
      )}
      {widgetVisibility === 'CUSTOM_RULE' && !isDefined(defaultFilterGroup) && (
        <StyledText>{t`This rule cannot be edited here. Select Everyone to remove it.`}</StyledText>
      )}
    </StyledContainer>
  );
};
