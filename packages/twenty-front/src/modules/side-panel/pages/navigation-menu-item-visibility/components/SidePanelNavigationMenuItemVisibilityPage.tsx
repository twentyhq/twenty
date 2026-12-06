import { ConditionalAvailabilityFilterBuilder } from '@/conditional-availability/filter-builder/components/ConditionalAvailabilityFilterBuilder';
import { convertConditionalAvailabilityFilterOrGroupToNode } from '@/conditional-availability/filter-builder/filters-to-nodes/utils/convertConditionalAvailabilityFilterOrGroupToNode';
import { useConditionalAvailabilityFilterFields } from '@/conditional-availability/filter-builder/hooks/useConditionalAvailabilityFilterFields';
import { convertConditionalAvailabilityNodeToFilterGroup } from '@/conditional-availability/filter-builder/nodes-to-filters/utils/convertConditionalAvailabilityNodeToFilterGroup';
import { type ConditionalAvailabilityFilterGroup } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterGroup';
import { createEmptyConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/utils/createEmptyConditionalAvailabilityFilter';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { navigationMenuItemVisibilityRequestComponentState } from '@/side-panel/pages/navigation-menu-item-visibility/states/navigationMenuItemVisibilityRequestComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';
import { v4 } from 'uuid';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[5]};
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledText = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
`;

const SidePanelNavigationMenuItemVisibilityPageContent = ({
  item,
}: {
  item: Pick<NavigationMenuItem, 'id' | 'conditionalAvailability'>;
}) => {
  const { t } = useLingui();
  const { updateItem } = useNavigationMenuItemEditController('workspace');
  const filterFields = useConditionalAvailabilityFilterFields({
    objectMetadataId: null,
  });

  const [defaultFilterGroup] =
    useState<ConditionalAvailabilityFilterGroup | null>(() =>
      isDefined(item.conditionalAvailability)
        ? convertConditionalAvailabilityNodeToFilterGroup({
            node: item.conditionalAvailability as ConditionalEvaluationNode,
            filterFields,
          })
        : {
            type: 'filterGroup',
            id: v4(),
            logicalOperator: doNotTranslate('AND'),
            children: [
              createEmptyConditionalAvailabilityFilter({
                variable: 'currentRole',
              }),
            ],
          },
    );

  return (
    <StyledContainer>
      {isDefined(defaultFilterGroup) ? (
        <ConditionalAvailabilityFilterBuilder
          instanceId={`navigation-menu-item-visibility-${item.id}`}
          filterFields={filterFields}
          defaultValue={defaultFilterGroup}
          onFilterSettingsUpdate={(filterSettings) =>
            updateItem(item.id, {
              conditionalAvailability:
                convertConditionalAvailabilityFilterOrGroupToNode({
                  filterOrGroup: filterSettings,
                }),
            })
          }
        />
      ) : (
        <StyledText>{t`This rule cannot be edited here. Select Everyone to remove it.`}</StyledText>
      )}
    </StyledContainer>
  );
};

export const SidePanelNavigationMenuItemVisibilityPage = () => {
  const navigationMenuItemVisibilityRequest = useAtomComponentStateValue(
    navigationMenuItemVisibilityRequestComponentState,
  );
  const { currentItems, isDraftMode } =
    useNavigationMenuItemEditController('workspace');

  const item = currentItems.find(
    ({ id }) =>
      id === navigationMenuItemVisibilityRequest?.navigationMenuItemId,
  );

  if (!isDraftMode || !isDefined(item)) {
    return null;
  }

  return (
    <SidePanelNavigationMenuItemVisibilityPageContent
      key={item.id}
      item={item}
    />
  );
};
