import { readFile } from 'node:fs/promises';
import { relative } from 'node:path';

import { isDefined } from 'twenty-shared/utils';

import { listApplicationSourceFiles } from '@/app/source/list-application-source-files';
import { CliError } from '@/output/cli-error';

const WORKSPACE_APPLICATION_DEFINER = 'defineWorkspaceApplication';

export const isWorkspaceApplicationProject = async (
  appPath: string,
): Promise<boolean> => {
  const sources = await Promise.all(
    (await listApplicationSourceFiles(appPath)).map(async (filePath) => ({
      filePath,
      fileContent: await readFile(filePath, 'utf8'),
    })),
  );

  if (
    !sources.some(({ fileContent }) =>
      fileContent.includes(WORKSPACE_APPLICATION_DEFINER),
    )
  ) {
    return false;
  }

  // Loads TypeScript, so only for the projects that may need it
  const { DEFINE_ENTITY_KEYS, extractDefineEntity } =
    await import('@/app/source/extract-define-entity');
  const applicationDefinitions = sources.flatMap((source) => {
    const definer = extractDefineEntity(source);

    return isDefined(definer) && DEFINE_ENTITY_KEYS[definer] === 'application'
      ? [{ definer, relativePath: relative(appPath, source.filePath) }]
      : [];
  });

  if (
    !applicationDefinitions.some(
      ({ definer }) => definer === WORKSPACE_APPLICATION_DEFINER,
    )
  ) {
    return false;
  }

  if (applicationDefinitions.length > 1) {
    throw new CliError({
      code: 'SDK_SOURCE_UNSUPPORTED',
      message: `The project declares more than one application: ${applicationDefinitions
        .map(({ definer, relativePath }) => `${definer} in ${relativePath}`)
        .join(', ')}.`,
      hint: 'Keep a single defineApplication or defineWorkspaceApplication file.',
    });
  }

  return true;
};
