import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  type FrontComponentManifest,
  type Manifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { SCRIPT_EXTENSION } from '@/app/bundles/constants/script-extension';
import {
  doSourcesUseNamedExport,
  parseSource,
} from '@/app/bundles/do-sources-use-named-export';

type FrontComponentToolCallApprovalUsage = Required<
  Pick<FrontComponentManifest, 'usesToolCallApproval' | 'usesApprovalCard'>
>;

export const getFrontComponentToolCallApprovalUsage = async ({
  appPath,
  outputDir,
  manifest,
  frontComponentSourcePaths,
}: {
  appPath: string;
  outputDir: string;
  manifest: Pick<Manifest, 'logicFunctions' | 'frontComponents'>;
  frontComponentSourcePaths: Map<string, string[]>;
}): Promise<Map<string, FrontComponentToolCallApprovalUsage>> => {
  const toolFrontComponentUniversalIdentifiers = new Set(
    manifest.logicFunctions
      .map(
        ({ toolTriggerSettings }) =>
          toolTriggerSettings?.frontComponentUniversalIdentifier,
      )
      .filter(isDefined),
  );
  const usage = new Map<string, FrontComponentToolCallApprovalUsage>();

  for (const {
    universalIdentifier,
    sourceComponentPath,
  } of manifest.frontComponents) {
    const sourcePaths = frontComponentSourcePaths.get(sourceComponentPath);

    if (
      !toolFrontComponentUniversalIdentifiers.has(universalIdentifier) ||
      !isDefined(sourcePaths)
    ) {
      continue;
    }

    // The output copies, since the app's files can change during the typecheck.
    const sourceFiles = await Promise.all(
      sourcePaths
        .filter((filePath) => SCRIPT_EXTENSION.test(filePath))
        .map(async (filePath) =>
          parseSource({
            filePath,
            fileContent: await readFile(
              join(appPath, outputDir, filePath),
              'utf8',
            ),
          }),
        ),
    );

    usage.set(sourceComponentPath, {
      usesToolCallApproval: doSourcesUseNamedExport({
        sourceFiles,
        exportName: 'useToolCallApproval',
        moduleSpecifiers: ['twenty-sdk/front-component'],
      }),
      usesApprovalCard: doSourcesUseNamedExport({
        sourceFiles,
        exportName: 'ApprovalCard',
        moduleSpecifiers: [
          'twenty-ui',
          'twenty-ui/components',
          'twenty-ui/components/feedback',
        ],
      }),
    });
  }

  return usage;
};
