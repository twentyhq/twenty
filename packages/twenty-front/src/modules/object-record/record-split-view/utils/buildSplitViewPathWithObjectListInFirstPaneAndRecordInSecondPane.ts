import { type Path } from 'react-router-dom';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SPLIT_VIEW_SECOND_PANE_URL_FRAGMENT_SEARCH_PARAMETER } from '@/object-record/record-split-view/constants/SplitViewSecondPaneUrlFragmentSearchParameter';
import { SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX } from '@/object-record/record-split-view/constants/SplitViewSecondPaneSearchParameterPrefix';
import { buildSplitViewPathFromPaneLocations } from '@/object-record/record-split-view/utils/buildSplitViewPathFromPaneLocations';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import { isNonEmptyString } from '@sniptt/guards';
import { SIDE_PANEL_PATH_SEARCH_PARAM } from '@/side-panel/routing/constants/SidePanelPathSearchParam';

const WORKSPACE_SEARCH_PARAMETERS = new Set([
  SIDE_PANEL_PATH_SEARCH_PARAM,
  'action',
  'via',
  'returnToPath',
  'billingCheckoutSession',
  'inviteToken',
]);

export const buildSplitViewPathWithObjectListInFirstPaneAndRecordInSecondPane =
  ({
    objectMetadataItem,
    objectRecordId,
    recordLocation,
    listViewId,
  }: {
    objectMetadataItem: Pick<
      EnrichedObjectMetadataItem,
      'nameSingular' | 'namePlural'
    >;
    objectRecordId: string;
    recordLocation?: Pick<Path, 'search' | 'hash'>;
    listViewId?: string | null;
  }) => {
    const listSearch = new URLSearchParams();
    const recordSearch = new URLSearchParams();
    for (const [key, value] of new URLSearchParams(recordLocation?.search)) {
      if (
        key === SPLIT_VIEW_SECOND_PANE_URL_FRAGMENT_SEARCH_PARAMETER ||
        key.startsWith(SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX)
      ) {
        continue;
      }
      if (WORKSPACE_SEARCH_PARAMETERS.has(key) || key === 'viewId') {
        listSearch.append(key, value);
      }
      if (!WORKSPACE_SEARCH_PARAMETERS.has(key)) {
        recordSearch.append(key, value);
      }
    }
    if (isNonEmptyString(listViewId)) {
      listSearch.set('viewId', listViewId);
    }
    return buildSplitViewPathFromPaneLocations({
      firstPaneLocation: {
        pathname: getAppPath(AppPath.RecordIndexPage, {
          objectNamePlural: objectMetadataItem.namePlural,
        }),
        search: listSearch.toString(),
        hash: '',
      },
      secondPaneLocation: {
        pathname: getAppPath(AppPath.RecordShowPage, {
          objectNameSingular: objectMetadataItem.nameSingular,
          objectRecordId,
        }),
        search: recordSearch.toString(),
        hash: recordLocation?.hash ?? '',
      },
    });
  };
