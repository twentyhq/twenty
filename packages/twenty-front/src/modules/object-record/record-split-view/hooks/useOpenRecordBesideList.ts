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
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewPaneLocation } from '@/object-record/record-split-view/types/SplitViewPaneLocation';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';

export const useOpenRecordBesideList = () => {
  const store = useStore();
  const appNavigator = useContext(AppNavigatorContext);
  const splitViewPane = useContext(SplitViewPaneContext);

  const getListLocation = ({
    objectMetadataItem,
    listViewId,
  }: {
    objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'namePlural'>;
    listViewId?: string | null;
  }): SplitViewPaneLocation => {
    if (isDefined(splitViewPane)) {
      return splitViewPane.pane === 'second'
        ? splitViewPane.paneLocations.secondPaneLocation
        : splitViewPane.paneLocations.firstPaneLocation;
    }

    return {
      pathname: getAppPath(AppPath.RecordIndexPage, {
        objectNamePlural: objectMetadataItem.namePlural,
      }),
      search: isNonEmptyString(listViewId)
        ? `?${new URLSearchParams({ viewId: listViewId }).toString()}`
        : '',
      hash: '',
    };
  };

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
  }): SplitViewPane => {
    assertIsDefinedOrThrow(appNavigator);

    const recordLocation = {
      pathname: getAppPath(AppPath.RecordShowPage, {
        objectNameSingular: objectMetadataItem.nameSingular,
        objectRecordId: recordId,
      }),
      search: '',
      hash: '',
    };

    const isListInSecondPane = splitViewPane?.pane === 'second';
    const recordPane: SplitViewPane = isListInSecondPane ? 'first' : 'second';

    const listLocation = getListLocation({ objectMetadataItem, listViewId });

    const splitViewPath = getSplitViewPath(
      isListInSecondPane
        ? {
            firstPaneLocation: recordLocation,
            secondPaneLocation: listLocation,
          }
        : {
            firstPaneLocation: listLocation,
            secondPaneLocation: recordLocation,
          },
    );

    const hiddenPaneAtom = splitViewHiddenPaneFamilyState.atomFamily(
      objectMetadataItem.id,
    );

    if (store.get(hiddenPaneAtom) === recordPane) {
      store.set(hiddenPaneAtom, null);
    }

    if (isDefined(splitViewPath)) {
      appNavigator.push(splitViewPath);
    }

    return recordPane;
  };

  return { openRecordBesideList };
};
