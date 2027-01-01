import { type CONDITIONAL_EVALUATION_FUNCTIONS } from 'twenty-shared/conditional-evaluation';
import { type CommandMenuContextApi } from 'twenty-shared/types';

type ExpressionPlaceholders = CommandMenuContextApi &
  typeof CONDITIONAL_EVALUATION_FUNCTIONS;

const isPromiseUnwrapProbe = (property: string | symbol): boolean =>
  property === 'then';

const isSymbolProbe = (property: string | symbol): boolean =>
  typeof property === 'symbol';

function createExpressionOnlyPlaceholder<
  TName extends keyof ExpressionPlaceholders,
>(name: TName): ExpressionPlaceholders[TName];
function createExpressionOnlyPlaceholder(name: string): unknown {
  const fail = (): never => {
    throw new Error(
      `"${name}" from twenty-sdk can only be used inside a command's conditionalAvailabilityExpression, not at runtime.`,
    );
  };

  const handler: ProxyHandler<() => void> = {
    get: (_target, property) => {
      if (isPromiseUnwrapProbe(property) || isSymbolProbe(property)) {
        return undefined;
      }

      return fail();
    },
    apply: fail,
    construct: fail,
    has: fail,
  };

  return new Proxy(function expressionOnlyPlaceholder() {}, handler);
}

export const pageType = createExpressionOnlyPlaceholder('pageType');

export const isInSidePanel = createExpressionOnlyPlaceholder('isInSidePanel');

export const isInSplitView = createExpressionOnlyPlaceholder('isInSplitView');

export const panePosition = createExpressionOnlyPlaceholder('panePosition');

export const isDashboardPageLayoutInEditMode = createExpressionOnlyPlaceholder(
  'isDashboardPageLayoutInEditMode',
);

export const isLayoutCustomizationModeEnabled = createExpressionOnlyPlaceholder(
  'isLayoutCustomizationModeEnabled',
);

export const favoriteRecordIds =
  createExpressionOnlyPlaceholder('favoriteRecordIds');

export const isSelectAll = createExpressionOnlyPlaceholder('isSelectAll');

export const hasAnySoftDeleteFilterOnView = createExpressionOnlyPlaceholder(
  'hasAnySoftDeleteFilterOnView',
);

export const numberOfSelectedRecords = createExpressionOnlyPlaceholder(
  'numberOfSelectedRecords',
);

export const objectPermissions =
  createExpressionOnlyPlaceholder('objectPermissions');

export const selectedRecords =
  createExpressionOnlyPlaceholder('selectedRecords');

export const currentRecord = createExpressionOnlyPlaceholder('currentRecord');

export const currentRole = createExpressionOnlyPlaceholder('currentRole');

export const currentWorkspaceMember = createExpressionOnlyPlaceholder(
  'currentWorkspaceMember',
);

export const device = createExpressionOnlyPlaceholder('device');

export const featureFlags = createExpressionOnlyPlaceholder('featureFlags');

export const targetObjectReadPermissions = createExpressionOnlyPlaceholder(
  'targetObjectReadPermissions',
);

export const targetObjectWritePermissions = createExpressionOnlyPlaceholder(
  'targetObjectWritePermissions',
);

export const canImpersonate = createExpressionOnlyPlaceholder('canImpersonate');

export const canAccessFullAdminPanel = createExpressionOnlyPlaceholder(
  'canAccessFullAdminPanel',
);

export const objectMetadataItem =
  createExpressionOnlyPlaceholder('objectMetadataItem');

export const objectMetadataLabel = createExpressionOnlyPlaceholder(
  'objectMetadataLabel',
);

export const nativePageKey = createExpressionOnlyPlaceholder('nativePageKey');

export const currentView = createExpressionOnlyPlaceholder('currentView');

export const isDefined = createExpressionOnlyPlaceholder('isDefined') as (
  value: unknown,
) => boolean;

export const isNonEmptyString = createExpressionOnlyPlaceholder(
  'isNonEmptyString',
) as (value: unknown) => boolean;

export const includes = createExpressionOnlyPlaceholder('includes') as (
  array: unknown,
  value: unknown,
) => boolean;

export const every = createExpressionOnlyPlaceholder('every') as (
  array: unknown,
  prop: string,
) => boolean;

export const everyDefined = createExpressionOnlyPlaceholder('everyDefined') as (
  array: unknown,
  prop: string,
) => boolean;

export const everyEquals = createExpressionOnlyPlaceholder('everyEquals') as (
  array: unknown,
  prop: string,
  value: unknown,
) => boolean;

export const some = createExpressionOnlyPlaceholder('some') as (
  array: unknown,
  prop: string,
) => boolean;

export const someDefined = createExpressionOnlyPlaceholder('someDefined') as (
  array: unknown,
  prop: string,
) => boolean;

export const someEquals = createExpressionOnlyPlaceholder('someEquals') as (
  array: unknown,
  prop: string,
  value: unknown,
) => boolean;

export const none = createExpressionOnlyPlaceholder('none') as (
  array: unknown,
  prop: string,
) => boolean;

export const noneDefined = createExpressionOnlyPlaceholder('noneDefined') as (
  array: unknown,
  prop: string,
) => boolean;

export const noneEquals = createExpressionOnlyPlaceholder('noneEquals') as (
  array: unknown,
  prop: string,
  value: unknown,
) => boolean;

export const someNonEmptyString = createExpressionOnlyPlaceholder(
  'someNonEmptyString',
) as (array: unknown, prop: string) => boolean;

export const includesEvery = createExpressionOnlyPlaceholder(
  'includesEvery',
) as (array: unknown, prop: string, value: unknown) => boolean;
