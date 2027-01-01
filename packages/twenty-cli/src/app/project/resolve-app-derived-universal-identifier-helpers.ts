import { createRequire } from 'node:module';
import { join } from 'node:path';

import { type DerivedUniversalIdentifierHelpers } from '@/app/pull/build-derived-universal-identifier-calls';

const DERIVED_UNIVERSAL_IDENTIFIER_HELPER_NAMES = [
  'getFieldUniversalIdentifier',
  'getIndexFieldUniversalIdentifier',
  'getInitialViewFieldUniversalIdentifier',
  'getInitialViewUniversalIdentifier',
  'getSystemRecordPageLayoutUniversalIdentifier',
  'getSystemViewFieldUniversalIdentifier',
  'getSystemViewUniversalIdentifier',
] as const satisfies (keyof DerivedUniversalIdentifierHelpers)[];

export const resolveAppDerivedUniversalIdentifierHelpers = (
  appPath: string,
): DerivedUniversalIdentifierHelpers => {
  const appSdkDefine = createRequire(join(appPath, 'package.json'))(
    'twenty-sdk/define',
  );

  return Object.fromEntries(
    DERIVED_UNIVERSAL_IDENTIFIER_HELPER_NAMES.filter(
      (helperName) => typeof appSdkDefine[helperName] === 'function',
    ).map((helperName) => [helperName, appSdkDefine[helperName]]),
  );
};
