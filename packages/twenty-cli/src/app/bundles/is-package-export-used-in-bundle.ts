import ts from 'typescript';
import { isDefined } from 'twenty-shared/utils';

// esbuild bundles `export * from '<package>'` in a local barrel as
// `__reExport(barrel_exports, package_namespace)`.
const RE_EXPORT_HELPER_NAME = /^__reExport\d*$/;

const isReExportCall = (node: ts.Node): node is ts.CallExpression =>
  ts.isCallExpression(node) &&
  ts.isIdentifier(node.expression) &&
  RE_EXPORT_HELPER_NAME.test(node.expression.text);

const getReExportCalls = (node: ts.Node): ts.CallExpression[] => [
  ...(isReExportCall(node) ? [node] : []),
  ...node.getChildren().flatMap(getReExportCalls),
];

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

export const isPackageExportUsedInBundle = ({
  bundledSource,
  exportName,
  moduleSpecifiers,
}: {
  bundledSource: string;
  exportName: string;
  moduleSpecifiers: string[];
}): boolean => {
  const sourceFile = ts.createSourceFile(
    'bundle.js',
    bundledSource,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  );
  const localNames = new Set<string>();
  const namespaceNames = new Set<string>();

  for (const statement of sourceFile.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier) ||
      !moduleSpecifiers.includes(statement.moduleSpecifier.text)
    ) {
      continue;
    }

    const namedBindings = statement.importClause?.namedBindings;

    if (!isDefined(namedBindings)) {
      continue;
    }

    if (ts.isNamespaceImport(namedBindings)) {
      namespaceNames.add(namedBindings.name.text);
      continue;
    }

    for (const element of namedBindings.elements) {
      if ((element.propertyName ?? element.name).text === exportName) {
        localNames.add(element.name.text);
      }
    }
  }

  const reExportCalls = getReExportCalls(sourceFile);

  const isPackageNamespaceReExport = ({
    arguments: [, reExportedModule],
  }: ts.CallExpression) =>
    isDefined(reExportedModule) &&
    ts.isIdentifier(reExportedModule) &&
    namespaceNames.has(reExportedModule.text);

  const addReExportTargetsToNamespaces = (): void => {
    const knownNamespaceCount = namespaceNames.size;

    for (const reExportCall of reExportCalls.filter(
      isPackageNamespaceReExport,
    )) {
      const [target, , secondTarget] = reExportCall.arguments;

      for (const reExportTarget of [target, secondTarget]) {
        if (isDefined(reExportTarget) && ts.isIdentifier(reExportTarget)) {
          namespaceNames.add(reExportTarget.text);
        }
      }
    }

    if (namespaceNames.size > knownNamespaceCount) {
      addReExportTargetsToNamespaces();
    }
  };

  addReExportTargetsToNamespaces();

  const isUsed = (node: ts.Node): boolean => {
    if (
      ts.isImportDeclaration(node) ||
      ts.isExportDeclaration(node) ||
      (isReExportCall(node) && isPackageNamespaceReExport(node))
    ) {
      return false;
    }

    if (ts.isIdentifier(node) && !isDeclarationOrMemberName(node)) {
      if (localNames.has(node.text)) {
        return true;
      }

      if (namespaceNames.has(node.text)) {
        return (
          !ts.isPropertyAccessExpression(node.parent) ||
          node.parent.name.text === exportName
        );
      }
    }

    return ts.forEachChild(node, isUsed) ?? false;
  };

  return isUsed(sourceFile);
};
