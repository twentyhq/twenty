import { isNonEmptyString } from '@sniptt/guards';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';

export const getRecordBesideListSplitViewPath = ({
  objectMetadataItem,
  objectRecordId,
  listViewId,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'namePlural'
  >;
  objectRecordId: string;
  listViewId?: string | null;
}) =>
  getSplitViewPath({
    firstPaneLocation: {
      pathname: getAppPath(AppPath.RecordIndexPage, {
        objectNamePlural: objectMetadataItem.namePlural,
      }),
      search: isNonEmptyString(listViewId)
        ? `?${new URLSearchParams({ viewId: listViewId }).toString()}`
        : '',
      hash: '',
    },
    secondPaneLocation: {
      pathname: getAppPath(AppPath.RecordShowPage, {
        objectNameSingular: objectMetadataItem.nameSingular,
        objectRecordId,
      }),
      search: '',
      hash: '',
    },
  });
