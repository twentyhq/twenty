import { isNonEmptyString } from '@sniptt/guards';
import { type getDefaultStore } from 'jotai';
import { parsePath, type Path } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { copyRecordPageActiveTabId } from '@/page-layout/utils/copyRecordPageActiveTabId';
import { getRecordShowParamsFromPath } from '@/side-panel/routing/utils/getRecordShowParamsFromPath';

export const keepActiveTabWhenReplacingSecondPaneRecord = ({
  secondPaneLocation,
  destinationPath,
  store,
}: {
  secondPaneLocation: Pick<Path, 'pathname'> | null;
  destinationPath: string;
  store: ReturnType<typeof getDefaultStore>;
}) => {
  if (
    !isDefined(secondPaneLocation) ||
    isNonEmptyString(parsePath(destinationPath).hash)
  ) {
    return;
  }

  const displayedRecord = getRecordShowParamsFromPath(
    secondPaneLocation.pathname,
  );
  const destinationRecord = getRecordShowParamsFromPath(destinationPath);

  if (
    !isDefined(displayedRecord) ||
    !isDefined(destinationRecord) ||
    displayedRecord.objectNameSingular !== destinationRecord.objectNameSingular
  ) {
    return;
  }

  copyRecordPageActiveTabId({
    objectNameSingular: destinationRecord.objectNameSingular,
    sourceRecordId: displayedRecord.objectRecordId,
    destinationRecordId: destinationRecord.objectRecordId,
    store,
  });
};
