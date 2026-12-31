import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import * as ts from 'typescript';
import { isDefined } from 'twenty-shared/utils';

import { type PullWrite } from '@/app/pull/plan-pull-writes';
import { type ScannedSourceFile } from '@/app/source/scan-project-source-files';
import { type AppExportFile } from '@/app/types/app-export.type';

export const APPLICATION_UNIVERSAL_IDENTIFIER_CONSTANT_NAME =
  'APPLICATION_UNIVERSAL_IDENTIFIER';

const CONSTANT_MODULE = 'constants/universal-identifiers';
const CONSTANT_PATH = `src/${CONSTANT_MODULE}.ts`;

export type ApplicationIdentifierSource =
  | { kind: 'constant' | 'application-definition'; relativePath: string }
  | { kind: 'workspace-application' };

const toPosixPath = (value: string): string => value.split('\\').join('/');

const getImportSpecifiers = (content: string): string[] =>
  ts.preProcessFile(content).importedFiles.map(({ fileName }) => fileName);

// Every pulled file imports the source, so it must not import any of them back
const importsOnlySdk = (content: string): boolean =>
  getImportSpecifiers(content).every((specifier) =>
    specifier.startsWith('twenty-sdk'),
  );

export const resolveApplicationIdentifierSource = async ({
  appPath,
  applicationUniversalIdentifier,
  scannedFiles,
  exportedFiles,
}: {
  appPath: string;
  applicationUniversalIdentifier: string;
  scannedFiles: ScannedSourceFile[];
  exportedFiles: AppExportFile[];
}): Promise<{
  source: ApplicationIdentifierSource | undefined;
  constantWrite?: PullWrite<string>;
}> => {
  const constantSource: ApplicationIdentifierSource = {
    kind: 'constant',
    relativePath: CONSTANT_PATH,
  };
  const applicationFile = scannedFiles.find(
    (file) => file.entityKey === 'application',
  );
  if (applicationFile?.targetFunctionName === 'defineWorkspaceApplication') {
    return { source: { kind: 'workspace-application' } };
  }

  const applicationPath = isDefined(applicationFile)
    ? toPosixPath(applicationFile.relativePath)
    : undefined;
  const constantContent = scannedFiles.some(
    (file) => toPosixPath(file.relativePath) === CONSTANT_PATH,
  )
    ? await readFile(join(appPath, CONSTANT_PATH), 'utf8')
    : exportedFiles.find(({ path }) => path === CONSTANT_PATH)?.content;

  if (!isDefined(applicationPath) && !isDefined(constantContent)) {
    return {
      source: constantSource,
      constantWrite: {
        kind: 'source',
        universalIdentifier: `source/${CONSTANT_PATH}`,
        relativePath: CONSTANT_PATH,
        content: `export const ${APPLICATION_UNIVERSAL_IDENTIFIER_CONSTANT_NAME} =\n  '${applicationUniversalIdentifier}';\n`,
        requiredSdkExports: [],
        isRegeneration: false,
      },
    };
  }

  const isConstantUsable =
    isDefined(constantContent) &&
    importsOnlySdk(constantContent) &&
    new RegExp(
      `export const ${APPLICATION_UNIVERSAL_IDENTIFIER_CONSTANT_NAME}\\s*=\\s*['"]${applicationUniversalIdentifier}['"]`,
      'i',
    ).test(constantContent);

  if (!isDefined(applicationPath)) {
    return { source: isConstantUsable ? constantSource : undefined };
  }

  const applicationContent = await readFile(
    join(appPath, applicationPath),
    'utf8',
  );

  if (
    isConstantUsable &&
    applicationContent.includes(
      APPLICATION_UNIVERSAL_IDENTIFIER_CONSTANT_NAME,
    ) &&
    getImportSpecifiers(applicationContent).some((specifier) =>
      specifier.endsWith(CONSTANT_MODULE),
    )
  ) {
    return { source: constantSource };
  }

  return {
    source: importsOnlySdk(applicationContent)
      ? {
          kind: 'application-definition',
          relativePath: applicationPath,
        }
      : undefined,
  };
};
