import { FeatureFlagKey } from 'twenty-shared/types';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FeatureFlagMap } from 'src/engine/core-modules/feature-flag/interfaces/feature-flag-map.interface';
import { type UniversalFlatRoleTarget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-target.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { findRequestedFlatRoleOfEditableGrant } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/find-requested-flat-role-of-editable-grant.util';

const REQUESTED_ROLE = {
  universalIdentifier: 'requested-role',
} as UniversalFlatRole;

const findRequestedFlatRole = ({
  roleTargetUniversalIdentifiers = ['agent-target', 'application-target'],
  isFlagEnabled = true,
  isSystemBuild = false,
  applicationOverrides = {},
}: {
  roleTargetUniversalIdentifiers?: string[];
  isFlagEnabled?: boolean;
  isSystemBuild?: boolean;
  applicationOverrides?: Partial<FlatApplication>;
} = {}) =>
  findRequestedFlatRoleOfEditableGrant({
    flatRole: { roleTargetUniversalIdentifiers },
    flatRoleMaps: {
      byUniversalIdentifier: { 'requested-role': REQUESTED_ROLE },
    },
    flatRoleTargetMaps: {
      byUniversalIdentifier: {
        'agent-target': {
          targetApplicationUniversalIdentifier: null,
        } as UniversalFlatRoleTarget,
        'application-target': {
          targetApplicationUniversalIdentifier: 'application',
        } as UniversalFlatRoleTarget,
      },
    },
    featureFlagsMap: {
      [FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED]: isFlagEnabled,
    } as FeatureFlagMap,
    buildOptions: {
      isSystemBuild,
      workspaceCustomApplicationUniversalIdentifier: 'custom-application',
      flatApplicationMaps: {
        byId: {
          'application-id': {
            id: 'application-id',
            universalIdentifier: 'application',
            sourceType: ApplicationRegistrationSourceType.TARBALL,
            requestedRoleUniversalIdentifier: 'requested-role',
            deletedAt: null,
            ...applicationOverrides,
          } as FlatApplication,
        },
        idByUniversalIdentifier: { application: 'application-id' },
      },
    },
  });

describe('findRequestedFlatRoleOfEditableGrant', () => {
  it('finds the role requested by the application the grant is assigned to', () => {
    expect(findRequestedFlatRole()).toBe(REQUESTED_ROLE);
  });

  it.each<[string, Parameters<typeof findRequestedFlatRole>[0]]>([
    [
      'the role is not assigned to an application',
      { roleTargetUniversalIdentifiers: ['agent-target'] },
    ],
    ['the feature flag is off', { isFlagEnabled: false }],
    ['the change comes from the system', { isSystemBuild: true }],
    [
      'the application is LOCAL',
      {
        applicationOverrides: {
          sourceType: ApplicationRegistrationSourceType.LOCAL,
        },
      },
    ],
    [
      'the application is deleted',
      { applicationOverrides: { deletedAt: new Date() } },
    ],
    [
      'the application requests no role',
      { applicationOverrides: { requestedRoleUniversalIdentifier: null } },
    ],
    [
      'the requested role is gone',
      { applicationOverrides: { requestedRoleUniversalIdentifier: 'gone' } },
    ],
  ])('finds nothing when %s', (_reason, args) => {
    expect(findRequestedFlatRole(args)).toBeUndefined();
  });
});
