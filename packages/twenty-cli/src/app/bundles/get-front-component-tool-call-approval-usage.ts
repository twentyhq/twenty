import { join } from 'node:path';
import {
  type FrontComponentManifest,
  type LogicFunctionManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { bundleFrontComponentSource } from '@/app/bundles/bundle-front-component-source';
import { isPackageExportUsedInBundle } from '@/app/bundles/is-package-export-used-in-bundle';

type FrontComponentToolCallApprovalUsage = Required<
  Pick<FrontComponentManifest, 'usesToolCallApproval' | 'usesApprovalCard'>
>;

export const getFrontComponentToolCallApprovalUsage = async ({
  appPath,
  outputDir,
  manifest,
}: {
  appPath: string;
  outputDir: string;
  manifest: {
    logicFunctions: Pick<LogicFunctionManifest, 'toolTriggerSettings'>[];
    frontComponents: Pick<
      FrontComponentManifest,
      'universalIdentifier' | 'sourceComponentPath'
    >[];
  };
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
    if (!toolFrontComponentUniversalIdentifiers.has(universalIdentifier)) {
      continue;
    }

    const bundledSource = await bundleFrontComponentSource({
      appPath,
      sourceCopyDirectory: join(appPath, outputDir),
      sourceComponentPath,
    });

    usage.set(sourceComponentPath, {
      usesToolCallApproval: isPackageExportUsedInBundle({
        bundledSource,
        exportName: 'useToolCallApproval',
        moduleSpecifiers: ['twenty-sdk/front-component'],
      }),
      usesApprovalCard: isPackageExportUsedInBundle({
        bundledSource,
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
