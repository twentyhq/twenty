// Same shape as AppPath.RecordShowPage, without pulling Twenty's router into the add-in
export const getRecordUrl = ({
  frontendUrl,
  objectName,
  recordId,
}: {
  frontendUrl: string;
  objectName: string;
  recordId: string;
}): string =>
  `${frontendUrl.replace(/\/$/, '')}/object/${encodeURIComponent(objectName)}/${encodeURIComponent(recordId)}`;
