import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type FrontComponentManifest } from 'twenty-shared/application';

import { SCRIPT_EXTENSION } from '@/app/bundles/constants/script-extension';
import { doesSourceUseNamedImport } from '@/app/bundles/does-source-use-named-import';

type FrontComponentToolCallApprovalUsage = Required<
  Pick<FrontComponentManifest, 'usesToolCallApproval' | 'usesApprovalCard'>
>;

export const getFrontComponentToolCallApprovalUsage = async ({
  appPath,
  frontComponentSourcePaths,
}: {
  appPath: string;
  frontComponentSourcePaths: Map<string, string[]>;
}): Promise<Map<string, FrontComponentToolCallApprovalUsage>> => {
  const usage = new Map<string, FrontComponentToolCallApprovalUsage>();

  for (const [sourceComponentPath, sourcePaths] of frontComponentSourcePaths) {
    const sources = await Promise.all(
      sourcePaths
        .filter((filePath) => SCRIPT_EXTENSION.test(filePath))
        .map(async (filePath) => ({
          filePath,
          fileContent: await readFile(join(appPath, filePath), 'utf8'),
        })),
    );

    usage.set(sourceComponentPath, {
      usesToolCallApproval: sources.some((source) =>
        doesSourceUseNamedImport({
          ...source,
          importName: 'useToolCallApproval',
          moduleSpecifier: 'twenty-sdk/front-component',
        }),
      ),
      // A local barrel re-exporting the card is used from files this check cannot link back
      usesApprovalCard: sources.some((source) =>
        doesSourceUseNamedImport({
          ...source,
          importName: 'ApprovalCard',
          moduleSpecifier: 'twenty-ui/components/feedback',
          isReExportCounted: true,
        }),
      ),
    });
  }

  return usage;
};
