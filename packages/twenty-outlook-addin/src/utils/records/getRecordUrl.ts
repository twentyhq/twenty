import { AppPath } from 'twenty-shared/types';

// Params are filled here rather than with getAppPath, which pulls in react-router
export const getRecordUrl = ({
  frontendUrl,
  objectName,
  recordId,
}: {
  frontendUrl: string;
  objectName: string;
  recordId: string;
}): string => {
  const recordPath = AppPath.RecordShowPage.replace(
    ':objectNameSingular',
    encodeURIComponent(objectName),
  ).replace(':objectRecordId', encodeURIComponent(recordId));

  return `${frontendUrl.replace(/\/$/, '')}${recordPath}`;
};
