import { readFile } from 'node:fs/promises';
import { join, posix } from 'node:path';

import * as ts from 'typescript';
import { FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type PullWrite } from '@/app/pull/plan-pull-writes';
import { printString } from '@/app/pull/print-typescript-value';
import { type ScannedSourceFile } from '@/app/source/scan-project-source-files';
import { type AppExportFile } from '@/app/types/app-export.type';

export const APPLICATION_UNIVERSAL_IDENTIFIER_CONSTANT_NAME =
  'APPLICATION_UNIVERSAL_IDENTIFIER';

const CONSTANT_FOLDER = 'src/constants';
const CONSTANT_FILE_BASE_NAMES = [
  'universal-identifiers',
  'application-universal-identifier',
];

export type ApplicationIdentifierSource = {
  kind: 'constant' | 'application-definition';
  relativePath: string;
};

const toPosixPath = (value: string): string => value.split('\\').join('/');

const removeExtension = (relativePath: string): string =>
  relativePath.replace(/\.tsx?$/, '');

const parseSource = ({
  relativePath,
  content,
}: {
  relativePath: string;
  content: string;
}): ts.SourceFile =>
  ts.createSourceFile(relativePath, content, ts.ScriptTarget.Latest, true);

// Only a file importing nothing but the SDK can be imported by every definition without a cycle
const hasOnlySdkImports = (sourceFile: ts.SourceFile): boolean =>
  sourceFile.statements.every(
    (statement) =>
      !(
        ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)
      ) ||
      !isDefined(statement.moduleSpecifier) ||
      (ts.isStringLiteral(statement.moduleSpecifier) &&
        /^twenty-sdk(\/|$)/.test(statement.moduleSpecifier.text)),
  );

const declaresConstant = ({
  sourceFile,
  applicationUniversalIdentifier,
}: {
  sourceFile: ts.SourceFile;
  applicationUniversalIdentifier: string;
}): boolean =>
  sourceFile.statements.some(
    (statement) =>
      ts.isVariableStatement(statement) &&
      statement.modifiers?.some(
        (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
      ) &&
      statement.declarationList.declarations.some(
        ({ name, initializer }) =>
          ts.isIdentifier(name) &&
          name.text === APPLICATION_UNIVERSAL_IDENTIFIER_CONSTANT_NAME &&
          isDefined(initializer) &&
          ts.isStringLiteralLike(initializer) &&
          initializer.text.toLowerCase() ===
            applicationUniversalIdentifier.toLowerCase(),
      ),
  );

const isConstantFile = ({
  relativePath,
  content,
  applicationUniversalIdentifier,
}: {
  relativePath: string;
  content: string;
  applicationUniversalIdentifier: string;
}): boolean => {
  const sourceFile = parseSource({ relativePath, content });

  return (
    hasOnlySdkImports(sourceFile) &&
    declaresConstant({ sourceFile, applicationUniversalIdentifier })
  );
};

const findConstantImportSpecifier = (
  sourceFile: ts.SourceFile,
): string | undefined => {
  for (const statement of sourceFile.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier)
    ) {
      continue;
    }

    const namedBindings = statement.importClause?.namedBindings;

    if (
      isDefined(namedBindings) &&
      ts.isNamedImports(namedBindings) &&
      namedBindings.elements.some(
        ({ name, propertyName }) =>
          !isDefined(propertyName) &&
          name.text === APPLICATION_UNIVERSAL_IDENTIFIER_CONSTANT_NAME,
      )
    ) {
      return statement.moduleSpecifier.text;
    }
  }

  return undefined;
};

const usesConstantAsIdentifier = (sourceFile: ts.SourceFile): boolean =>
  sourceFile.statements.some((statement) => {
    if (
      !ts.isExportAssignment(statement) ||
      !ts.isCallExpression(statement.expression)
    ) {
      return false;
    }

    const [config] = statement.expression.arguments;

    return (
      isDefined(config) &&
      ts.isObjectLiteralExpression(config) &&
      config.properties.some(
        (property) =>
          ts.isPropertyAssignment(property) &&
          ts.isIdentifier(property.name) &&
          property.name.text === 'universalIdentifier' &&
          ts.isIdentifier(property.initializer) &&
          property.initializer.text ===
            APPLICATION_UNIVERSAL_IDENTIFIER_CONSTANT_NAME,
      )
    );
  });

const findImportedFile = ({
  importSpecifier,
  importingPath,
  relativePaths,
}: {
  importSpecifier: string;
  importingPath: string;
  relativePaths: string[];
}): string | undefined => {
  const specifier = removeExtension(importSpecifier);

  if (specifier.startsWith('.')) {
    const importedPath = posix.join(posix.dirname(importingPath), specifier);

    return relativePaths.find(
      (relativePath) => removeExtension(relativePath) === importedPath,
    );
  }

  const aliasedPath = specifier.replace(/^[@~]\//, '');

  return relativePaths.find((relativePath) =>
    `/${removeExtension(relativePath)}`.endsWith(`/${aliasedPath}`),
  );
};

const resolveExistingApplicationSource = async ({
  appPath,
  applicationPath,
  relativePaths,
  applicationUniversalIdentifier,
}: {
  appPath: string;
  applicationPath: string;
  relativePaths: string[];
  applicationUniversalIdentifier: string;
}): Promise<ApplicationIdentifierSource | undefined> => {
  const applicationSource = parseSource({
    relativePath: applicationPath,
    content: await readFile(join(appPath, applicationPath), 'utf8'),
  });
  const importSpecifier = findConstantImportSpecifier(applicationSource);
  const constantPath = isDefined(importSpecifier)
    ? findImportedFile({
        importSpecifier,
        importingPath: applicationPath,
        relativePaths,
      })
    : undefined;

  if (
    isDefined(constantPath) &&
    usesConstantAsIdentifier(applicationSource) &&
    isConstantFile({
      relativePath: constantPath,
      content: await readFile(join(appPath, constantPath), 'utf8'),
      applicationUniversalIdentifier,
    })
  ) {
    return { kind: 'constant', relativePath: constantPath };
  }

  return hasOnlySdkImports(applicationSource)
    ? { kind: 'application-definition', relativePath: applicationPath }
    : undefined;
};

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
  const relativePaths = scannedFiles.map((file) =>
    toPosixPath(file.relativePath),
  );
  const applicationFile = scannedFiles.find(
    (file) => file.entityKey === 'application',
  );

  if (isDefined(applicationFile)) {
    return {
      source: await resolveExistingApplicationSource({
        appPath,
        applicationPath: toPosixPath(applicationFile.relativePath),
        relativePaths,
        applicationUniversalIdentifier,
      }),
    };
  }

  const exportedSourceFiles = exportedFiles.filter(
    ({ folder }) => folder === FileFolder.Source,
  );
  const exportedConstantFile = exportedSourceFiles.find(
    ({ path, content, encoding }) =>
      encoding !== 'base64' &&
      /\.tsx?$/.test(path) &&
      isConstantFile({
        relativePath: path,
        content,
        applicationUniversalIdentifier,
      }),
  );

  if (isDefined(exportedConstantFile)) {
    return {
      source: { kind: 'constant', relativePath: exportedConstantFile.path },
    };
  }

  const takenPaths = new Set(
    [...relativePaths, ...exportedSourceFiles.map(({ path }) => path)].map(
      (path) => path.toLowerCase(),
    ),
  );

  for (const fileBaseName of CONSTANT_FILE_BASE_NAMES) {
    const relativePath = `${CONSTANT_FOLDER}/${fileBaseName}.ts`;

    if (!takenPaths.has(relativePath)) {
      return {
        source: { kind: 'constant', relativePath },
        constantWrite: {
          kind: 'source',
          universalIdentifier: `source/${relativePath}`,
          relativePath,
          content: `export const ${APPLICATION_UNIVERSAL_IDENTIFIER_CONSTANT_NAME} =\n  ${printString(applicationUniversalIdentifier)};\n`,
          requiredSdkExports: [],
          isRegeneration: false,
        },
      };
    }

    if (
      relativePaths.includes(relativePath) &&
      isConstantFile({
        relativePath,
        content: await readFile(join(appPath, relativePath), 'utf8'),
        applicationUniversalIdentifier,
      })
    ) {
      return { source: { kind: 'constant', relativePath } };
    }
  }

  return { source: undefined };
};
