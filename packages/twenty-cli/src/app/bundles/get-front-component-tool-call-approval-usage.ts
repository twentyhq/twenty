import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type FrontComponentManifest } from 'twenty-shared/application';

import { SCRIPT_EXTENSION } from '@/app/bundles/constants/script-extension';
import { doSourcesUseNamedExport } from '@/app/bundles/do-sources-use-named-export';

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
      usesToolCallApproval: doSourcesUseNamedExport({
        sources,
        exportName: 'useToolCallApproval',
        moduleSpecifiers: ['twenty-sdk/front-component'],
        usage: 'call',
      }),
      usesApprovalCard: doSourcesUseNamedExport({
        sources,
        exportName: 'ApprovalCard',
        moduleSpecifiers: [
          'twenty-ui',
          'twenty-ui/components',
          'twenty-ui/components/feedback',
        ],
        usage: 'render',
      }),
    });
  }

  return usage;
};
