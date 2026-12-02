import { isNonEmptyString } from '@sniptt/guards';
import { type Path } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

export const getAdjacentRecordPath = ({
  objectNameSingular,
  recordId,
  location,
}: {
  objectNameSingular: string;
  recordId: string;
  location: Pick<Path, 'search' | 'hash'>;
}) => {
  const viewId = new URLSearchParams(location.search).get('viewId');
  return (
    getAppPath(
      AppPath.RecordShowPage,
      { objectNameSingular, objectRecordId: recordId },
      { viewId: isNonEmptyString(viewId) ? viewId : undefined },
    ) + location.hash
  );
};
