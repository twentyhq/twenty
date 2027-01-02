import { isObject } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type SelectableListPreselection } from '@/ui/layout/selectable-list/types/SelectableListPreselection';
import { useSelectableList } from '@/ui/layout/selectable-list/hooks/useSelectableList';
import { selectableItemIdsComponentState } from '@/ui/layout/selectable-list/states/selectableItemIdsComponentState';
import { selectedItemIdComponentState } from '@/ui/layout/selectable-list/states/selectedItemIdComponentState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';

type UseSyncSelectableListItemsParams = {
  selectableListInstanceId: string;
  selectableItemIdArray: string[];
  preselection: SelectableListPreselection;
};

export const useSyncSelectableListItems = ({
  selectableListInstanceId,
  selectableItemIdArray,
  preselection,
}: UseSyncSelectableListItemsParams) => {
  const store = useStore();

  const isPreselectionEnabled = preselection !== 'none';
  const itemIdToPreselect = isObject(preselection)
    ? preselection.itemId
    : undefined;

  const { resetSelectedItem, setSelectedItemId } = useSelectableList(
    selectableListInstanceId,
  );

  const setSelectableItemIds = useSetAtomComponentState(
    selectableItemIdsComponentState,
    selectableListInstanceId,
  );

  useEffect(() => {
    setSelectableItemIds(selectableItemIdArray);

    if (!isPreselectionEnabled) {
      return;
    }

    const itemIdToSelect = itemIdToPreselect ?? selectableItemIdArray[0];

    if (!isDefined(itemIdToSelect)) {
      resetSelectedItem();
      return;
    }

    const selectedItemId = store.get(
      selectedItemIdComponentState.atomFamily({
        instanceId: selectableListInstanceId,
      }),
    );

    if (
      !isDefined(selectedItemId) ||
      !selectableItemIdArray.includes(selectedItemId)
    ) {
      setSelectedItemId(itemIdToSelect);
    }
  }, [
    selectableItemIdArray,
    selectableListInstanceId,
    setSelectableItemIds,
    isPreselectionEnabled,
    itemIdToPreselect,
    resetSelectedItem,
    setSelectedItemId,
    store,
  ]);

  useEffect(
    () => () => {
      if (isPreselectionEnabled) {
        resetSelectedItem();
      }
    },
    [resetSelectedItem, isPreselectionEnabled],
  );
};
