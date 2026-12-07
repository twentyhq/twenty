import { isDefined } from 'twenty-shared/utils';

type SizedToolInfo = { name: string };

export const splitToolInfosWithinBytes = <ToolInfo extends SizedToolInfo>({
  toolInfos,
  maxBytes,
}: {
  toolInfos: ToolInfo[];
  maxBytes: number | undefined;
}): { returnedToolInfos: ToolInfo[]; deferredToolNames: string[] } => {
  if (!isDefined(maxBytes)) {
    return { returnedToolInfos: toolInfos, deferredToolNames: [] };
  }

  const returnedToolInfos: ToolInfo[] = [];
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
