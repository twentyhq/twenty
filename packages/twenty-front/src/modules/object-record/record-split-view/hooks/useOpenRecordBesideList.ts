import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useContext } from 'react';
import { AppPath } from 'twenty-shared/types';
import {
  assertIsDefinedOrThrow,
  getAppPath,
  isDefined,
} from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';

export const useOpenRecordBesideList = () => {
  const store = useStore();
  const appNavigator = useContext(AppNavigatorContext);
  const splitViewPane = useContext(SplitViewPaneContext);

  const openRecordBesideList = ({
    objectMetadataItem,
    recordId,
    listViewId,
  }: {
    objectMetadataItem: Pick<
      EnrichedObjectMetadataItem,
      'id' | 'nameSingular' | 'namePlural'
    >;
    recordId: string;
    listViewId?: string | null;
  }) => {
    assertIsDefinedOrThrow(appNavigator);

    const recordPath = getAppPath(AppPath.RecordShowPage, {
      objectNameSingular: objectMetadataItem.nameSingular,
      objectRecordId: recordId,
    });

    if (isDefined(splitViewPane)) {
      appNavigator.push(recordPath);

      return;
    }

    const hiddenPaneAtom = splitViewHiddenPaneFamilyState.atomFamily(
      objectMetadataItem.id,
    );

    if (store.get(hiddenPaneAtom) === 'second') {
      store.set(hiddenPaneAtom, null);
    }

    const splitViewPath = getSplitViewPath({
      firstPaneLocation: {
        pathname: getAppPath(AppPath.RecordIndexPage, {
          objectNamePlural: objectMetadataItem.namePlural,
        }),
        search: isNonEmptyString(listViewId)
          ? `?${new URLSearchParams({ viewId: listViewId }).toString()}`
          : '',
        hash: '',
      },
      secondPaneLocation: { pathname: recordPath, search: '', hash: '' },
    });

    if (isDefined(splitViewPath)) {
      appNavigator.push(splitViewPath);
    }
  };

  return { openRecordBesideList };
};
