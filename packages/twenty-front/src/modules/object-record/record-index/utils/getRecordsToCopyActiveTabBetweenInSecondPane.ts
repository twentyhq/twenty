import { isNonEmptyString } from '@sniptt/guards';
import { parsePath, type Path } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { getRecordShowParamsFromPath } from '@/side-panel/routing/utils/getRecordShowParamsFromPath';

export const getRecordsToCopyActiveTabBetweenInSecondPane = ({
  secondPaneLocation,
  destinationPath,
}: {
  secondPaneLocation: Pick<Path, 'pathname'> | null;
  destinationPath: string;
}) => {
  if (
    !isDefined(secondPaneLocation) ||
    isNonEmptyString(parsePath(destinationPath).hash)
  ) {
    return null;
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
    return null;
  }

  return {
    objectNameSingular: destinationRecord.objectNameSingular,
    sourceRecordId: displayedRecord.objectRecordId,
    destinationRecordId: destinationRecord.objectRecordId,
  };
};
