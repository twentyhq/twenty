import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';

export const getRecordBesideListSplitViewPath = ({
  objectMetadataItem,
  objectRecordId,
  listSearch = '',
  recordHash = '',
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'namePlural'
  >;
  objectRecordId: string;
  listSearch?: string;
  recordHash?: string;
}) =>
  getSplitViewPath({
    firstPaneLocation: {
      pathname: getAppPath(AppPath.RecordIndexPage, {
        objectNamePlural: objectMetadataItem.namePlural,
      }),
      search: listSearch,
      hash: '',
    },
    secondPaneLocation: {
      pathname: getAppPath(AppPath.RecordShowPage, {
        objectNameSingular: objectMetadataItem.nameSingular,
        objectRecordId,
      }),
      search: '',
      hash: recordHash,
    },
  });
