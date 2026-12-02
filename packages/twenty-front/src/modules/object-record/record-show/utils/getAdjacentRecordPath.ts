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
}) =>
  getAppPath(
    AppPath.RecordShowPage,
    { objectNameSingular, objectRecordId: recordId },
    { viewId: new URLSearchParams(location.search).get('viewId') },
  ) + location.hash;
