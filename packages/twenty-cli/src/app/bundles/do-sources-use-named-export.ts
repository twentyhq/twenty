import ts from 'typescript';
import { isDefined } from 'twenty-shared/utils';

type Source = {
  filePath: string;
  fileContent: string;
};

const parseSource = ({ filePath, fileContent }: Source) =>
  ts.createSourceFile(filePath, fileContent, ts.ScriptTarget.Latest, true);

const getSpecifierText = (specifier: ts.Expression | undefined) =>
  isDefined(specifier) && ts.isStringLiteral(specifier)
    ? specifier.text
    : undefined;

const getImportedName = (specifier: ts.ImportSpecifier | ts.ExportSpecifier) =>
  (specifier.propertyName ?? specifier.name).text;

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

// Any value use counts: whether a referenced card ends up rendered cannot be
// followed through styled(), memo() or a local alias, and a wrong "unused"
// blocks a working app from being published.
export const doSourcesUseNamedExport = ({
  sources,
  exportName,
  moduleSpecifiers,
}: {
  sources: Source[];
  exportName: string;
  moduleSpecifiers: string[];
}): boolean => {
  if (!sources.some(({ fileContent }) => fileContent.includes(exportName))) {
    return false;
  }

  const sourceFiles = sources.map(parseSource);
  const isFromModule = (specifier: ts.Expression | undefined) =>
    moduleSpecifiers.includes(getSpecifierText(specifier) ?? '');

  // Names under which the app's own files re-export the export, so a file
  // importing it from a local barrel is linked back to the package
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

    for (const statement of sourceFile.statements) {
      if (
        ts.isImportDeclaration(statement) &&
        !statement.importClause?.isTypeOnly
      ) {
        const namedBindings = statement.importClause?.namedBindings;
        const isFromPackage = isFromModule(statement.moduleSpecifier);

        if (isDefined(namedBindings) && ts.isNamedImports(namedBindings)) {
          namedBindings.elements
            .filter(
              (element) =>
                !element.isTypeOnly &&
                isExportName({ name: getImportedName(element), isFromPackage }),
            )
            .forEach((element) => importedLocalNames.add(element.name.text));
        }
      }

      if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) {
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

      exportClause.elements
        .filter(
          (element) =>
            !element.isTypeOnly &&
            (isDefined(moduleSpecifier)
              ? isExportName({ name: getImportedName(element), isFromPackage })
              : importedLocalNames.has(getImportedName(element))),
        )
        .forEach((element) => reExportedNames.add(element.name.text));
    }
  };

  // A barrel can rename what another barrel re-exports, so one pass is not enough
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

    for (const statement of sourceFile.statements) {
      if (
        !ts.isImportDeclaration(statement) ||
        statement.importClause?.isTypeOnly
      ) {
        continue;
      }

      const isFromPackage = isFromModule(statement.moduleSpecifier);
      const namedBindings = statement.importClause?.namedBindings;

      if (!isDefined(namedBindings)) {
        continue;
      }

      if (ts.isNamespaceImport(namedBindings)) {
        if (isFromPackage) {
          packageNamespaceNames.add(namedBindings.name.text);
        } else if (reExportedNames.size > 0) {
          barrelNamespaceNames.add(namedBindings.name.text);
        }
        continue;
      }

      for (const element of namedBindings.elements) {
        const importedName = getImportedName(element);

        if (element.isTypeOnly) {
          continue;
        }

        if (isExportName({ name: importedName, isFromPackage })) {
          localNames.add(element.name.text);
        }

        if (!isFromPackage && reExportedNamespaceNames.has(importedName)) {
          packageNamespaceNames.add(element.name.text);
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

          // A namespace used whole (destructured, passed on) may reach the export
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
