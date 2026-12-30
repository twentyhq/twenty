import { type Manifest } from 'twenty-shared/application';
import { FileFolder } from 'twenty-shared/types';

import { type SkippedPullEntity } from '@/app/pull/build-pull-entities';
import { type AppExportFile } from '@/app/types/app-export.type';

// Logic function sources are restored as written, so a trigger added in the workspace has no place to be pulled to
export const findUndeclaredLogicFunctionTriggers = ({
  manifest: { logicFunctions = [] },
  files,
}: {
  manifest: Partial<Pick<Manifest, 'logicFunctions'>>;
  files: AppExportFile[];
}): SkippedPullEntity[] => {
  const sources = files
    .filter(({ folder }) => folder === FileFolder.Source)
    .map(({ content, encoding }) =>
      Buffer.from(content, encoding === 'base64' ? 'base64' : 'utf8')
        .toString('utf8')
        .toLowerCase(),
    );

  return logicFunctions.flatMap(({ sourceHandlerPath, triggers = [] }) =>
    triggers
      .filter(
        ({ universalIdentifier }) =>
          !sources.some((source) =>
            source.includes(universalIdentifier.toLowerCase()),
          ),
      )
      .map(({ universalIdentifier }) => ({
        kind: 'logicFunction',
        universalIdentifier,
        reason: `trigger added in the workspace; add it to the triggers of ${sourceHandlerPath}, or the next apply deletes it`,
      })),
  );
};
