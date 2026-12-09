import ts from 'typescript';
import { isDefined } from 'twenty-shared/utils';

type NamedExportUsage = 'call' | 'render';

type Source = {
  filePath: string;
  fileContent: string;
};

const parseSource = ({ filePath, fileContent }: Source) =>
  ts.createSourceFile(
    filePath,
    fileContent,
    ts.ScriptTarget.Latest,
    true,
    filePath.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

const getSpecifierText = (specifier: ts.Expression | undefined) =>
  isDefined(specifier) && ts.isStringLiteral(specifier)
    ? specifier.text
    : undefined;

const getImportedName = (specifier: ts.ImportSpecifier | ts.ExportSpecifier) =>
  (specifier.propertyName ?? specifier.name).text;

const isCreateElementCallee = (expression: ts.Expression) =>
  (ts.isIdentifier(expression) && expression.text === 'createElement') ||
  (ts.isPropertyAccessExpression(expression) &&
    expression.name.text === 'createElement');

export const doSourcesUseNamedExport = ({
  sources,
  exportName,
  moduleSpecifiers,
  usage,
}: {
  sources: Source[];
  exportName: string;
  moduleSpecifiers: string[];
  usage: NamedExportUsage;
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

  for (const sourceFile of sourceFiles) {
    const importedLocalNames = new Set<string>();

    for (const statement of sourceFile.statements) {
      if (
        ts.isImportDeclaration(statement) &&
        isFromModule(statement.moduleSpecifier) &&
        !statement.importClause?.isTypeOnly
      ) {
        const namedBindings = statement.importClause?.namedBindings;

        if (isDefined(namedBindings) && ts.isNamedImports(namedBindings)) {
          namedBindings.elements
            .filter(
              (element) =>
                !element.isTypeOnly && getImportedName(element) === exportName,
            )
            .forEach((element) => importedLocalNames.add(element.name.text));
        }
      }

      if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) {
        continue;
      }

      const { exportClause, moduleSpecifier } = statement;

      if (isDefined(moduleSpecifier) && !isFromModule(moduleSpecifier)) {
        continue;
      }

      if (!isDefined(exportClause)) {
        reExportedNames.add(exportName);
        continue;
      }

      if (ts.isNamespaceExport(exportClause)) {
        reExportedNamespaceNames.add(exportClause.name.text);
        continue;
      }

      exportClause.elements
        .filter(
          (element) =>
            !element.isTypeOnly &&
            (isDefined(moduleSpecifier)
              ? getImportedName(element) === exportName
              : importedLocalNames.has(getImportedName(element))),
        )
        .forEach((element) => reExportedNames.add(element.name.text));
    }
  }

  return sourceFiles.some((sourceFile) => {
    const localNames = new Set<string>();
    const namespaceNames = new Set<string>();

    for (const statement of sourceFile.statements) {
      if (
        !ts.isImportDeclaration(statement) ||
        statement.importClause?.isTypeOnly
      ) {
        continue;
      }

      const isPackageImport = isFromModule(statement.moduleSpecifier);
      const namedBindings = statement.importClause?.namedBindings;

      if (!isDefined(namedBindings)) {
        continue;
      }

      if (ts.isNamespaceImport(namedBindings)) {
        if (isPackageImport || reExportedNames.has(exportName)) {
          namespaceNames.add(namedBindings.name.text);
        }
        continue;
      }

      for (const element of namedBindings.elements) {
        const importedName = getImportedName(element);

        if (element.isTypeOnly) {
          continue;
        }

        if (
          isPackageImport
            ? importedName === exportName
            : reExportedNames.has(importedName)
        ) {
          localNames.add(element.name.text);
        }

        if (!isPackageImport && reExportedNamespaceNames.has(importedName)) {
          namespaceNames.add(element.name.text);
        }
      }
    }

    if (localNames.size === 0 && namespaceNames.size === 0) {
      return false;
    }

    const isExportReference = (expression: ts.Node | undefined) =>
      isDefined(expression) &&
      ((ts.isIdentifier(expression) && localNames.has(expression.text)) ||
        (ts.isPropertyAccessExpression(expression) &&
          ts.isIdentifier(expression.expression) &&
          namespaceNames.has(expression.expression.text) &&
          expression.name.text === exportName));

    const isUsage = (node: ts.Node): boolean => {
      if (
        usage === 'call' &&
        ts.isCallExpression(node) &&
        isExportReference(node.expression)
      ) {
        return true;
      }

      if (usage === 'render') {
        if (
          (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
          isExportReference(node.tagName)
        ) {
          return true;
        }

        if (
          ts.isCallExpression(node) &&
          isCreateElementCallee(node.expression) &&
          isExportReference(node.arguments[0])
        ) {
          return true;
        }
      }

      return ts.forEachChild(node, isUsage) ?? false;
    };

    return isUsage(sourceFile);
  });
};
