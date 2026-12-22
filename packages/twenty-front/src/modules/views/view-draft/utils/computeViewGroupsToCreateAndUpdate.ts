import { isDefined } from 'twenty-shared/utils';

import { type ViewGroup } from '@/views/types/ViewGroup';

export const computeViewGroupsToCreateAndUpdate = ({
  viewGroupsToSave,
  currentViewGroups,
}: {
  viewGroupsToSave: ViewGroup[];
  currentViewGroups: ViewGroup[];
}) => {
  const currentViewGroupByFieldValue = new Map(
    currentViewGroups.map((viewGroup) => [viewGroup.fieldValue, viewGroup]),
  );

  const viewGroupsToCreate: ViewGroup[] = [];
  const viewGroupsToUpdate: ViewGroup[] = [];

  for (const { id, fieldValue, isVisible, position } of viewGroupsToSave) {
    const currentViewGroup = currentViewGroupByFieldValue.get(fieldValue);

    if (!isDefined(currentViewGroup)) {
      viewGroupsToCreate.push({ id, fieldValue, isVisible, position });
      continue;
    }

    if (
      currentViewGroup.isVisible !== isVisible ||
      currentViewGroup.position !== position
    ) {
      viewGroupsToUpdate.push({
        id: currentViewGroup.id,
        fieldValue,
        isVisible,
        position,
      });
    }
  }

  return { viewGroupsToCreate, viewGroupsToUpdate };
};
