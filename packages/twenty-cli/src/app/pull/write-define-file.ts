import { APPLICATION_UNIVERSAL_IDENTIFIER_CONSTANT_NAME } from '@/app/pull/resolve-application-identifier-source';
import { WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER_HELPER_NAME } from '@/app/workspace-application/workspace-application-universal-identifier-helper-name.constant';
import { type DerivedUniversalIdentifierCall } from '@/app/pull/build-derived-universal-identifier-calls';
import {
  type EnumSymbolResolver,
  printString,
  printTypescriptValue,
  type StringValueResolver,
  typescriptCall,
  typescriptExpression,
} from '@/app/pull/print-typescript-value';
import {
  AggregateOperations,
  DateDisplayFormat,
  FieldMetadataType,
  IndexType,
  NavigationMenuItemType,
  NumberDataType,
  ObjectOpenRecordIn,
  ObjectRecordGroupByDateGranularity,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  RelationOnDeleteAction,
  RelationType,
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
  ViewCalendarLayout,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewOpenRecordIn,
  ViewSortDirection,
  ViewType,
  WidgetType,
} from 'twenty-shared/types';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

const MAX_IMPORT_LINE_LENGTH = 80;

const APPLICATION_IMPORT_NAME = 'application';

export type DerivedUniversalIdentifierResolution = {
  applicationUniversalIdentifier: string;
  callByUniversalIdentifier: ReadonlyMap<
    string,
    DerivedUniversalIdentifierCall
  >;
  applicationIdentifierImport:
    | { kind: 'constant' | 'application-definition'; path: string }
    | { kind: 'workspace-application' };
};

export type EnumBinding = {
  path: string[];
  symbol: string;
  members: Record<string, string>;
};

const buildFieldEnumBindings = (prefix: string[]): EnumBinding[] => [
  {
    path: [...prefix, 'type'],
    symbol: 'FieldType',
    members: FieldMetadataType,
  },
  {
    path: [...prefix, 'universalSettings', 'relationType'],
    symbol: 'RelationType',
    members: RelationType,
  },
  {
    path: [...prefix, 'universalSettings', 'onDelete'],
    symbol: 'OnDeleteAction',
    members: RelationOnDeleteAction,
  },
  {
    path: [...prefix, 'universalSettings', 'dataType'],
    symbol: 'NumberDataType',
    members: NumberDataType,
  },
  {
    path: [...prefix, 'universalSettings', 'displayFormat'],
    symbol: 'DateDisplayFormat',
    members: DateDisplayFormat,
  },
];

export const FIELD_ENUM_BINDINGS: EnumBinding[] = buildFieldEnumBindings([]);

export const OBJECT_ENUM_BINDINGS: EnumBinding[] = [
  {
    path: ['openRecordIn'],
    symbol: 'ObjectOpenRecordIn',
    members: ObjectOpenRecordIn,
  },
  ...buildFieldEnumBindings(['fields', '[]']),
];

export const INDEX_ENUM_BINDINGS: EnumBinding[] = [
  { path: ['indexType'], symbol: 'IndexType', members: IndexType },
];

const ROW_LEVEL_RECORDS_PERMISSIONS_PREDICATE_GROUP_BOUND_DEPTH = 5;

const buildRowLevelRecordsPermissionsPath = (predicateGroupDepth: number) => [
  'recordsPermissions',
  'objects',
  '[]',
  'rowLevelRecordsPermissions',
  '[]',
  ...Array.from({ length: predicateGroupDepth }, () => [
    'predicateGroups',
    '[]',
  ]).flat(),
];

const buildRowLevelRecordsPermissionsEnumBindings = (): EnumBinding[] => [
  ...Array.from(
    { length: ROW_LEVEL_RECORDS_PERMISSIONS_PREDICATE_GROUP_BOUND_DEPTH + 1 },
    (_, predicateGroupDepth) => ({
      path: [
        ...buildRowLevelRecordsPermissionsPath(predicateGroupDepth),
        'predicates',
        '[]',
        'operand',
      ],
      symbol: 'RowLevelPermissionPredicateOperand',
      members: RowLevelPermissionPredicateOperand,
    }),
  ),
  ...Array.from(
    { length: ROW_LEVEL_RECORDS_PERMISSIONS_PREDICATE_GROUP_BOUND_DEPTH },
    (_, index) => ({
      path: [
        ...buildRowLevelRecordsPermissionsPath(index + 1),
        'logicalOperator',
      ],
      symbol: 'RowLevelPermissionPredicateGroupLogicalOperator',
      members: RowLevelPermissionPredicateGroupLogicalOperator,
    }),
  ),
];

export const buildRoleEnumBindings = (
  systemPermissionFlag: Record<string, string>,
): EnumBinding[] => [
  ...buildRowLevelRecordsPermissionsEnumBindings(),
  {
    path: ['rowLevelPermissionPredicateGroups', '[]', 'logicalOperator'],
    symbol: 'RowLevelPermissionPredicateGroupLogicalOperator',
    members: RowLevelPermissionPredicateGroupLogicalOperator,
  },
  {
    path: ['rowLevelPermissionPredicates', '[]', 'operand'],
    symbol: 'RowLevelPermissionPredicateOperand',
    members: RowLevelPermissionPredicateOperand,
  },
  {
    path: ['permissionFlagUniversalIdentifiers', '[]'],
    symbol: 'SystemPermissionFlag',
    members: systemPermissionFlag,
  },
];

export const ROLE_ENUM_BINDINGS = buildRoleEnumBindings(SystemPermissionFlag);

const buildAggregateOperationBinding = (path: string[]): EnumBinding => ({
  path,
  symbol: 'AggregateOperations',
  members: AggregateOperations,
});

const buildViewFieldRelationScopeEnumBindings = (
  prefix: string[],
): EnumBinding[] => [
  {
    path: [...prefix, 'filters', '[]', 'operand'],
    symbol: 'ViewFilterOperand',
    members: ViewFilterOperand,
  },
  {
    path: [...prefix, 'filterGroups', '[]', 'logicalOperator'],
    symbol: 'ViewFilterGroupLogicalOperator',
    members: ViewFilterGroupLogicalOperator,
  },
  {
    path: [...prefix, 'sorts', '[]', 'direction'],
    symbol: 'ViewSortDirection',
    members: ViewSortDirection,
  },
  buildAggregateOperationBinding([...prefix, 'aggregateOperation']),
];

export const VIEW_FIELD_ENUM_BINDINGS: EnumBinding[] = [
  buildAggregateOperationBinding(['aggregateOperation']),
  ...buildViewFieldRelationScopeEnumBindings(['relationScope']),
];

export const VIEW_ENUM_BINDINGS: EnumBinding[] = [
  { path: ['type'], symbol: 'ViewType', members: ViewType },
  {
    path: ['openRecordIn'],
    symbol: 'ViewOpenRecordIn',
    members: ViewOpenRecordIn,
  },
  buildAggregateOperationBinding(['kanbanAggregateOperation']),
  {
    path: ['calendarLayout'],
    symbol: 'ViewCalendarLayout',
    members: ViewCalendarLayout,
  },
  buildAggregateOperationBinding(['fields', '[]', 'aggregateOperation']),
  ...buildViewFieldRelationScopeEnumBindings(['fields', '[]', 'relationScope']),
  {
    path: ['filters', '[]', 'operand'],
    symbol: 'ViewFilterOperand',
    members: ViewFilterOperand,
  },
  {
    path: ['filterGroups', '[]', 'logicalOperator'],
    symbol: 'ViewFilterGroupLogicalOperator',
    members: ViewFilterGroupLogicalOperator,
  },
  {
    path: ['sorts', '[]', 'direction'],
    symbol: 'ViewSortDirection',
    members: ViewSortDirection,
  },
];

const buildPageLayoutWidgetEnumBindings = (prefix: string[]): EnumBinding[] => [
  { path: [...prefix, 'type'], symbol: 'WidgetType', members: WidgetType },
  {
    path: [...prefix, 'position', 'layoutMode'],
    symbol: 'PageLayoutTabLayoutMode',
    members: PageLayoutTabLayoutMode,
  },
  buildAggregateOperationBinding([
    ...prefix,
    'configuration',
    'aggregateOperation',
  ]),
  ...[
    'dateGranularity',
    'primaryAxisDateGranularity',
    'secondaryAxisGroupByDateGranularity',
  ].map((key) => ({
    path: [...prefix, 'configuration', key],
    symbol: 'ObjectRecordGroupByDateGranularity',
    members: ObjectRecordGroupByDateGranularity,
  })),
];

const buildPageLayoutTabEnumBindings = (prefix: string[]): EnumBinding[] => [
  {
    path: [...prefix, 'layoutMode'],
    symbol: 'PageLayoutTabLayoutMode',
    members: PageLayoutTabLayoutMode,
  },
  ...buildPageLayoutWidgetEnumBindings([...prefix, 'widgets', '[]']),
];

export const PAGE_LAYOUT_WIDGET_ENUM_BINDINGS: EnumBinding[] =
  buildPageLayoutWidgetEnumBindings([]);

export const PAGE_LAYOUT_TAB_ENUM_BINDINGS: EnumBinding[] =
  buildPageLayoutTabEnumBindings([]);

export const NAVIGATION_MENU_ITEM_ENUM_BINDINGS: EnumBinding[] = [
  {
    path: ['type'],
    symbol: 'NavigationMenuItemType',
    members: NavigationMenuItemType,
  },
];

export const PAGE_LAYOUT_ENUM_BINDINGS: EnumBinding[] = [
  { path: ['type'], symbol: 'PageLayoutType', members: PageLayoutType },
  ...buildPageLayoutTabEnumBindings(['tabs', '[]']),
];

const STEP_PATH = ['version', 'steps', '[]'];

const buildViewFilterOperandBinding = (path: string[]): EnumBinding => ({
  path,
  symbol: 'ViewFilterOperand',
  members: ViewFilterOperand,
});

// twenty-sdk/define exports no filter group operator enums, so those stay string literals.
export const WORKFLOW_ENUM_BINDINGS: EnumBinding[] = [
  buildViewFilterOperandBinding([
    'version',
    'trigger',
    'settings',
    'filter',
    'stepFilters',
    '[]',
    'operand',
  ]),
  buildViewFilterOperandBinding([
    ...STEP_PATH,
    'input',
    'stepFilters',
    '[]',
    'operand',
  ]),
  buildViewFilterOperandBinding([
    ...STEP_PATH,
    'input',
    'filter',
    'recordFilters',
    '[]',
    'operand',
  ]),
  {
    path: [...STEP_PATH, 'input', '[]', 'type'],
    symbol: 'FieldType',
    members: FieldMetadataType,
  },
];

const isSamePath = (left: string[], right: string[]): boolean =>
  left.length === right.length &&
  left.every((segment, index) => segment === right[index]);

export const writeDefineFile = ({
  definer,
  config,
  enumBindings = [],
  importStatements = [],
  derivedUniversalIdentifiers,
}: {
  definer: string;
  config: unknown;
  enumBindings?: EnumBinding[];
  importStatements?: string[];
  derivedUniversalIdentifiers?: DerivedUniversalIdentifierResolution;
}): { content: string; requiredSdkExports: string[] } => {
  const usedSymbols = new Set<string>();
  const localImportStatements = new Set<string>();

  const resolveEnumSymbol: EnumSymbolResolver = ({ path, value }) => {
    const binding = enumBindings.find((candidate) =>
      isSamePath(candidate.path, path),
    );

    if (!isDefined(binding)) {
      return undefined;
    }

    const memberName = Object.keys(binding.members).find(
      (key) => binding.members[key] === value,
    );

    if (!isDefined(memberName)) {
      return undefined;
    }

    usedSymbols.add(binding.symbol);

    return `${binding.symbol}.${memberName}`;
  };

  const resolveStringValue: StringValueResolver = (value) => {
    if (!isDefined(derivedUniversalIdentifiers)) {
      return undefined;
    }

    if (value === derivedUniversalIdentifiers.applicationUniversalIdentifier) {
      const { applicationIdentifierImport } = derivedUniversalIdentifiers;

      if (applicationIdentifierImport.kind === 'workspace-application') {
        usedSymbols.add(WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER_HELPER_NAME);

        return typescriptExpression(
          `${WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER_HELPER_NAME}()`,
        );
      }

      const { kind, path } = applicationIdentifierImport;

      if (kind === 'constant') {
        localImportStatements.add(
          `import { ${APPLICATION_UNIVERSAL_IDENTIFIER_CONSTANT_NAME} } from ${printString(path)};`,
        );

        return typescriptExpression(
          APPLICATION_UNIVERSAL_IDENTIFIER_CONSTANT_NAME,
        );
      }

      localImportStatements.add(
        `import ${APPLICATION_IMPORT_NAME} from ${printString(path)};`,
      );

      return typescriptExpression(
        `${APPLICATION_IMPORT_NAME}.config.universalIdentifier`,
      );
    }

    const call =
      derivedUniversalIdentifiers.callByUniversalIdentifier.get(value);

    if (!isDefined(call)) {
      return undefined;
    }

    usedSymbols.add(call.helperName);

    return typescriptCall({ callee: call.helperName, argument: call.argument });
  };

  const body = printTypescriptValue({
    value: config,
    resolveEnumSymbol,
    resolveStringValue,
  });
  const imported = [definer, ...[...usedSymbols].sort()];
  const singleLineImport = `import { ${imported.join(', ')} } from 'twenty-sdk/define';`;
  const importStatement =
    singleLineImport.length <= MAX_IMPORT_LINE_LENGTH
      ? singleLineImport
      : `import {\n${imported.map((name) => `  ${name},`).join('\n')}\n} from 'twenty-sdk/define';`;

  return {
    content: `${[
      [...importStatements, importStatement].join('\n'),
      ...(localImportStatements.size > 0
        ? [[...localImportStatements].join('\n')]
        : []),
    ].join('\n\n')}

export default ${definer}(${body});
`,
    requiredSdkExports: imported,
  };
};
