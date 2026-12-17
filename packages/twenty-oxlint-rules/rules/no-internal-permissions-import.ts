import { defineRule } from '@oxlint/plugins';

export const RULE_NAME = 'no-internal-permissions-import';

const INTERNAL_PERMISSIONS_IMPORT_PREFIX = 'src/engine/permissions/internal/';

const EXEMPT_FILE_REGEXES = [
  /\/src\/engine\/permissions\//,
  // Released upgrade commands cannot be rewritten
  /\/src\/database\/commands\/upgrade-version-command\//,
  /\/test\//,
  /\/__tests__\//,
  /\.spec\.ts$/,
  /\.integration-spec\.ts$/,
];

const isExemptFile = (filename: string): boolean =>
  EXEMPT_FILE_REGEXES.some((regex) => regex.test(filename));

export const rule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Forbid code outside the permissions module from importing its internal folder',
    },
    schema: [],
    messages: {
      noInternalPermissionsImport:
        "'{{ source }}' is private to the permissions module. Use one of its public services instead, or move the file out of internal/ if other modules really need it.",
    },
  },
  create: (context) => {
    if (isExemptFile(context.filename)) {
      return {};
    }

    const checkSource = (sourceNode: any) => {
      const source = sourceNode?.value;

      if (
        typeof source !== 'string' ||
        !source.startsWith(INTERNAL_PERMISSIONS_IMPORT_PREFIX)
      ) {
        return;
      }

      context.report({
        node: sourceNode,
        messageId: 'noInternalPermissionsImport',
        data: { source },
      });
    };

    return {
      ImportDeclaration: (node: any) => checkSource(node.source),
      ExportNamedDeclaration: (node: any) => checkSource(node.source),
      ExportAllDeclaration: (node: any) => checkSource(node.source),
      ImportExpression: (node: any) => checkSource(node.source),
    };
  },
});
