import ts from 'typescript';
import { isDefined } from 'twenty-shared/utils';

export const doesSourceUseNamedImport = ({
  fileContent,
  filePath,
  importName,
  moduleSpecifier,
  isReExportCounted = false,
}: {
  fileContent: string;
  filePath: string;
  importName: string;
  moduleSpecifier: string;
  isReExportCounted?: boolean;
}): boolean => {
  const isFromModule = (specifier: ts.Expression | undefined) =>
    isDefined(specifier) &&
    ts.isStringLiteral(specifier) &&
    specifier.text === moduleSpecifier;
  const isImportNameSpecifier = (
    specifier: ts.ImportSpecifier | ts.ExportSpecifier,
  ) =>
    !specifier.isTypeOnly &&
    (specifier.propertyName ?? specifier.name).text === importName;

  if (!fileContent.includes(importName)) {
    return false;
  }

  const sourceFile = ts.createSourceFile(
    filePath,
    fileContent,
    ts.ScriptTarget.Latest,
    true,
    filePath.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const localNames = new Set<string>();
  const namespaceNames = new Set<string>();

  for (const statement of sourceFile.statements) {
    if (
      isReExportCounted &&
      ts.isExportDeclaration(statement) &&
      !statement.isTypeOnly &&
      isFromModule(statement.moduleSpecifier)
    ) {
      const { exportClause } = statement;

      if (
        !isDefined(exportClause) ||
        ts.isNamespaceExport(exportClause) ||
        exportClause.elements.some(isImportNameSpecifier)
      ) {
        return true;
      }
    }

    if (
      !ts.isImportDeclaration(statement) ||
      !isFromModule(statement.moduleSpecifier)
    ) {
      continue;
    }

    const { importClause } = statement;

    if (!isDefined(importClause) || importClause.isTypeOnly) {
      continue;
    }

    const { namedBindings } = importClause;

    if (!isDefined(namedBindings)) {
      continue;
    }

    if (ts.isNamespaceImport(namedBindings)) {
      namespaceNames.add(namedBindings.name.text);
      continue;
    }

    namedBindings.elements
      .filter(isImportNameSpecifier)
      .forEach((element) => localNames.add(element.name.text));
  }

  const isImportUse = (node: ts.Node): boolean => {
    if (ts.isImportDeclaration(node)) {
      return false;
    }

    if (ts.isPropertyAccessExpression(node)) {
      return (
        (ts.isIdentifier(node.expression) &&
          namespaceNames.has(node.expression.text) &&
          node.name.text === importName) ||
        isImportUse(node.expression)
      );
    }

    if (ts.isIdentifier(node)) {
      return localNames.has(node.text);
    }

    return ts.forEachChild(node, isImportUse) ?? false;
  };

  return isImportUse(sourceFile);
};
