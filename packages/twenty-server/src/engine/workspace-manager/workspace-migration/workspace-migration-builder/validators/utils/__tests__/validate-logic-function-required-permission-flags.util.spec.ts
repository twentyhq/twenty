import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import {
  buildFlatPermissionFlag,
  buildStandardAppFlatPermissionFlag,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/__tests__/flat-permission-flag-validation.test-util';
import { validateLogicFunctionRequiredPermissionFlags } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-logic-function-required-permission-flags.util';

const EXA_APPLICATION = 'exa-application';

const flatPermissionFlagMaps = {
  byUniversalIdentifier: Object.fromEntries(
    [
      buildFlatPermissionFlag({
        universalIdentifier: 'exa-flag',
        key: 'EXA_WEB_SEARCH',
        permissionType: 'tool',
        applicationUniversalIdentifier: EXA_APPLICATION,
      }),
      buildFlatPermissionFlag({
        universalIdentifier: 'other-app-flag',
        key: 'OTHER',
        permissionType: 'tool',
        applicationUniversalIdentifier: 'other-application',
      }),
      buildStandardAppFlatPermissionFlag({
        universalIdentifier: 'send-email-flag',
        key: 'SEND_EMAIL_TOOL',
      }),
    ].map((flag) => [flag.universalIdentifier, flag]),
  ),
} as unknown as MetadataUniversalFlatEntityMaps<'permissionFlag'>;

const validate = (requiredPermissionFlagUniversalIdentifiers: string[]) =>
  validateLogicFunctionRequiredPermissionFlags({
    applicationUniversalIdentifier: EXA_APPLICATION,
    requiredPermissionFlagUniversalIdentifiers,
    flatPermissionFlagMaps,
  });

describe('validateLogicFunctionRequiredPermissionFlags', () => {
  it('accepts flags of the same application and system flags', () => {
    expect(validate(['exa-flag', 'send-email-flag'])).toEqual([]);
  });

  it('rejects a flag of another application', () => {
    expect(validate(['other-app-flag'])).toHaveLength(1);
  });

  it('rejects a flag the workspace lacks', () => {
    expect(validate(['missing-flag'])).toHaveLength(1);
  });
});
