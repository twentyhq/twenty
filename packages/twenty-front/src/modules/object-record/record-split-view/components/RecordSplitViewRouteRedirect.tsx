import { type ReactNode } from 'react';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { NavigatePreservingSearchAndHash } from '@/app/routing/components/NavigatePreservingSearchAndHash';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useIsRecordOpenedInSplitView } from '@/object-record/record-split-view/hooks/useIsRecordOpenedInSplitView';

type RecordSplitViewRouteRedirectProps = {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'namePlural'
  >;
  objectRecordId: string | undefined;
  children: ReactNode;
};

export const RecordSplitViewRouteRedirect = ({
  objectMetadataItem,
  objectRecordId,
  children,
}: RecordSplitViewRouteRedirectProps) => {
  const isRecordOpenedInSplitView =
    useIsRecordOpenedInSplitView(objectMetadataItem);

  if (!isRecordOpenedInSplitView || !isDefined(objectRecordId)) {
    return <>{children}</>;
  }

  return (
    <NavigatePreservingSearchAndHash
      to={getAppPath(AppPath.RecordSplitViewPage, {
        objectNamePlural: objectMetadataItem.namePlural,
        objectRecordId,
      })}
    />
  );
};
