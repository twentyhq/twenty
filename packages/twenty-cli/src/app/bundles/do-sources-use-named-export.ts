import { posix } from 'node:path';
import ts from 'typescript';
import { isDefined } from 'twenty-shared/utils';

import { SCRIPT_EXTENSION } from '@/app/bundles/constants/script-extension';

type Source = {
  filePath: string;
  fileContent: string;
};

type ValueImports = {
  bindings: { importedName: string; localName: string }[];
  namespaceName?: string;
};

export const parseSource = ({ filePath, fileContent }: Source) =>
  ts.createSourceFile(filePath, fileContent, ts.ScriptTarget.Latest, true);

const getSpecifierText = (specifier: ts.Expression | undefined) =>
  isDefined(specifier) && ts.isStringLiteral(specifier)
    ? specifier.text
    : undefined;

const getImportedName = (specifier: ts.ImportSpecifier | ts.ExportSpecifier) =>
  (specifier.propertyName ?? specifier.name).text;

const getValueImports = (
  importClause: ts.ImportClause | undefined,
): ValueImports => {
  if (
    !isDefined(importClause) ||
    importClause.phaseModifier === ts.SyntaxKind.TypeKeyword
  ) {
    return { bindings: [] };
  }

  const { name: defaultImport, namedBindings } = importClause;

  return {
    bindings: [
      ...(isDefined(defaultImport)
        ? [{ importedName: 'default', localName: defaultImport.text }]
        : []),
      ...(isDefined(namedBindings) && ts.isNamedImports(namedBindings)
        ? namedBindings.elements
            .filter((element) => !element.isTypeOnly)
            .map((element) => ({
              importedName: getImportedName(element),
              localName: element.name.text,
            }))
        : []),
    ],
    namespaceName:
      isDefined(namedBindings) && ts.isNamespaceImport(namedBindings)
        ? namedBindings.name.text
        : undefined,
  };
};

const isDeclarationOrMemberName = (identifier: ts.Identifier) => {
  const { parent } = identifier;

  if (ts.isShorthandPropertyAssignment(parent)) {
    return false;
  }

  return (
    ('name' in parent && parent.name === identifier) ||
    (ts.isBindingElement(parent) && parent.propertyName === identifier)
  );
};

export const doSourcesUseNamedExport = ({
  sourceFiles,
  exportName,
  moduleSpecifiers,
}: {
  sourceFiles: ts.SourceFile[];
  exportName: string;
  moduleSpecifiers: string[];
}): boolean => {
  if (!sourceFiles.some(({ text }) => text.includes(exportName))) {
    return false;
  }

  const isFromModule = (specifier: ts.Expression | undefined) =>
    moduleSpecifiers.includes(getSpecifierText(specifier) ?? '');

  const sourceModulePaths = new Set(
    sourceFiles.map(({ fileName }) => fileName.replace(SCRIPT_EXTENSION, '')),
  );

  // Resolves relative imports and the app template's src/* and ~/* aliases.
  const isFromSourceFile = ({
    importerPath,
    specifier,
  }: {
    importerPath: string;
    specifier: ts.Expression;
  }) => {
    const specifierText = getSpecifierText(specifier) ?? '';
    const modulePath = (
      specifierText.startsWith('.')
        ? posix.join(posix.dirname(importerPath), specifierText)
        : specifierText.replace(/^~\//, '')
    ).replace(SCRIPT_EXTENSION, '');

    return (
      sourceModulePaths.has(modulePath) ||
      sourceModulePaths.has(`${modulePath}/index`)
    );
  };

  const reExportedNames = new Set<string>();
  const reExportedNamespaceNames = new Set<string>();

  const isExportName = ({
    name,
    isFromPackage,
  }: {
    name: string;
    isFromPackage: boolean;
  }) => (isFromPackage ? name === exportName : reExportedNames.has(name));

  const collectReExports = (sourceFile: ts.SourceFile) => {
    const importedLocalNames = new Set<string>();
    const importedNamespaceLocalNames = new Set<string>();

    for (const statement of sourceFile.statements.filter(
      ts.isImportDeclaration,
    )) {
      const isFromPackage = isFromModule(statement.moduleSpecifier);
      const { bindings, namespaceName } = getValueImports(
        statement.importClause,
      );

      if (isFromPackage && isDefined(namespaceName)) {
        importedNamespaceLocalNames.add(namespaceName);
      }

      for (const { importedName, localName } of bindings) {
        if (isExportName({ name: importedName, isFromPackage })) {
          importedLocalNames.add(localName);
        }

        if (!isFromPackage && reExportedNamespaceNames.has(importedName)) {
          importedNamespaceLocalNames.add(localName);
        }
      }
    }

    for (const statement of sourceFile.statements.filter(
      ts.isExportDeclaration,
    )) {
      if (statement.isTypeOnly) {
        continue;
      }

      const { exportClause, moduleSpecifier } = statement;
      const isFromPackage = isFromModule(moduleSpecifier);

      if (!isDefined(exportClause)) {
        if (isFromPackage) {
          reExportedNames.add(exportName);
        }
        continue;
      }

      if (ts.isNamespaceExport(exportClause)) {
        if (isFromPackage) {
          reExportedNamespaceNames.add(exportClause.name.text);
        }
        continue;
      }

      for (const element of exportClause.elements) {
        if (element.isTypeOnly) {
          continue;
        }

        const importedName = getImportedName(element);

        if (
          isDefined(moduleSpecifier)
            ? isExportName({ name: importedName, isFromPackage })
            : importedLocalNames.has(importedName)
        ) {
          reExportedNames.add(element.name.text);
        }

        if (
          isDefined(moduleSpecifier)
            ? !isFromPackage && reExportedNamespaceNames.has(importedName)
            : importedNamespaceLocalNames.has(importedName)
        ) {
          reExportedNamespaceNames.add(element.name.text);
        }
      }
    }
  };

  const collectReExportsUntilStable = (): void => {
    const knownReExportCount =
      reExportedNames.size + reExportedNamespaceNames.size;

    sourceFiles.forEach(collectReExports);

    if (
      reExportedNames.size + reExportedNamespaceNames.size >
      knownReExportCount
    ) {
      collectReExportsUntilStable();
    }
  };

  collectReExportsUntilStable();

  return sourceFiles.some((sourceFile) => {
    const localNames = new Set<string>();
    const packageNamespaceNames = new Set<string>();
    const barrelNamespaceNames = new Set<string>();

    for (const statement of sourceFile.statements.filter(
      ts.isImportDeclaration,
    )) {
      const isFromPackage = isFromModule(statement.moduleSpecifier);
      const { bindings, namespaceName } = getValueImports(
        statement.importClause,
      );

      if (isDefined(namespaceName)) {
        if (isFromPackage) {
          packageNamespaceNames.add(namespaceName);
        } else if (
          reExportedNames.size > 0 &&
          isFromSourceFile({
            importerPath: sourceFile.fileName,
            specifier: statement.moduleSpecifier,
          })
        ) {
          barrelNamespaceNames.add(namespaceName);
        }
      }

      for (const { importedName, localName } of bindings) {
        if (isExportName({ name: importedName, isFromPackage })) {
          localNames.add(localName);
        }

        if (!isFromPackage && reExportedNamespaceNames.has(importedName)) {
          packageNamespaceNames.add(localName);
        }
      }
    }

    if (
      localNames.size === 0 &&
      packageNamespaceNames.size === 0 &&
      barrelNamespaceNames.size === 0
    ) {
      return false;
    }

    const isValueUse = (node: ts.Node): boolean => {
      if (
        ts.isImportDeclaration(node) ||
        ts.isExportDeclaration(node) ||
        ts.isTypeNode(node)
      ) {
        return false;
      }

      if (ts.isIdentifier(node) && !isDeclarationOrMemberName(node)) {
        if (localNames.has(node.text)) {
          return true;
        }

        const isPackageNamespace = packageNamespaceNames.has(node.text);

        if (isPackageNamespace || barrelNamespaceNames.has(node.text)) {
          const { parent } = node;

          return (
            !ts.isPropertyAccessExpression(parent) ||
            isExportName({
              name: parent.name.text,
              isFromPackage: isPackageNamespace,
            })
          );
        }
      }

      return ts.forEachChild(node, isValueUse) ?? false;
    };

    return isValueUse(sourceFile);
  });
};
