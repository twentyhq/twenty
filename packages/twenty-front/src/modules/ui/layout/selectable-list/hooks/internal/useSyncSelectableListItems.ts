import { isObject } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

import { type SelectableListPreselection } from '@/ui/layout/selectable-list/types/SelectableListPreselection';
import { useSelectableList } from '@/ui/layout/selectable-list/hooks/useSelectableList';
import { selectableItemIdsComponentState } from '@/ui/layout/selectable-list/states/selectableItemIdsComponentState';
import { selectedItemIdComponentState } from '@/ui/layout/selectable-list/states/selectedItemIdComponentState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { arrayToChunks } from '~/utils/array/arrayToChunks';

type UseSyncSelectableListItemsParams = {
  selectableListInstanceId: string;
  selectableItemIdArray?: string[];
  selectableItemIdMatrix?: string[][];
  preselection: SelectableListPreselection;
};

export const useSyncSelectableListItems = ({
  selectableListInstanceId,
  selectableItemIdArray,
  selectableItemIdMatrix,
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
    if (!selectableItemIdArray && !selectableItemIdMatrix) {
      throw new Error(
        doNotTranslate(
          'Either selectableItemIdArray or selectableItemIdsMatrix must be provided',
        ),
      );
    }

    if (isDefined(selectableItemIdMatrix)) {
      setSelectableItemIds(selectableItemIdMatrix);
    }

    if (isDefined(selectableItemIdArray)) {
      setSelectableItemIds(arrayToChunks(selectableItemIdArray, 1));
    }

    if (!isPreselectionEnabled) {
      return;
    }

    const itemIds =
      selectableItemIdArray ?? selectableItemIdMatrix?.flat() ?? [];
    const itemIdToSelect = itemIdToPreselect ?? itemIds[0];

    if (!isDefined(itemIdToSelect)) {
      resetSelectedItem();
      return;
    }

    const selectedItemId = store.get(
      selectedItemIdComponentState.atomFamily({
        instanceId: selectableListInstanceId,
      }),
    );

    if (!isDefined(selectedItemId) || !itemIds.includes(selectedItemId)) {
      setSelectedItemId(itemIdToSelect);
    }
  }, [
    selectableItemIdArray,
    selectableItemIdMatrix,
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
