import { isDefined } from 'twenty-shared/utils';

export const splitToolInfosWithinBytes = <TToolInfo extends { name: string }>({
  toolInfos,
  maxBytes,
}: {
  toolInfos: TToolInfo[];
  maxBytes: number | undefined;
}): { returnedToolInfos: TToolInfo[]; deferredToolNames: string[] } => {
  if (!isDefined(maxBytes)) {
    return { returnedToolInfos: toolInfos, deferredToolNames: [] };
  }

  const returnedToolInfos: TToolInfo[] = [];
  const deferredToolNames: string[] = [];
  let returnedBytes = 0;

  for (const toolInfo of toolInfos) {
    const toolInfoBytes = Buffer.byteLength(JSON.stringify(toolInfo));
    const fitsWithReturnedToolInfos = returnedBytes + toolInfoBytes <= maxBytes;

    if (returnedToolInfos.length > 0 && !fitsWithReturnedToolInfos) {
      deferredToolNames.push(toolInfo.name);
      continue;
    }

    returnedToolInfos.push(toolInfo);
    returnedBytes += toolInfoBytes;
  }

  return { returnedToolInfos, deferredToolNames };
};
