import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { type UniversalFlatRoleTarget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-target.type';
import { getApplicationEditingOwnGrantErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-application-editing-own-grant-errors.util';

const GRANTED_APPLICATION_UNIVERSAL_IDENTIFIER = 'granted-application';
const GRANTED_APPLICATION_ID = 'granted-application-id';

const applicationAuthContext = {
  type: 'application',
  workspace: { id: 'workspace-id' },
  application: { id: GRANTED_APPLICATION_ID },
} as WorkspaceAuthContext;

const getErrors = ({
  roleTargetUniversalIdentifiers = ['application-target'],
  isSystemBuild = false,
  authContext = applicationAuthContext,
}: {
  roleTargetUniversalIdentifiers?: string[];
  isSystemBuild?: boolean;
  authContext?: WorkspaceAuthContext;
} = {}) =>
  getApplicationEditingOwnGrantErrors({
    flatRole: { roleTargetUniversalIdentifiers },
    flatRoleTargetMaps: {
      byUniversalIdentifier: {
        'application-target': {
          targetApplicationUniversalIdentifier:
            GRANTED_APPLICATION_UNIVERSAL_IDENTIFIER,
        } as UniversalFlatRoleTarget,
      },
    },
    buildOptions: {
      isSystemBuild,
      authContext,
      flatApplicationMaps: {
        byId: {
          [GRANTED_APPLICATION_ID]: {
            id: GRANTED_APPLICATION_ID,
            universalIdentifier: GRANTED_APPLICATION_UNIVERSAL_IDENTIFIER,
          } as FlatApplication,
        },
        idByUniversalIdentifier: {
          [GRANTED_APPLICATION_UNIVERSAL_IDENTIFIER]: GRANTED_APPLICATION_ID,
        },
      },
    },
  });

describe('getApplicationEditingOwnGrantErrors', () => {
  it('refuses an application editing its own grant', () => {
    const errors = getErrors();

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(PermissionsExceptionCode.PERMISSION_DENIED);
  });

  it('refuses an actor reaching the grant through an application access-limit', () => {
    const errors = getErrors({
      authContext: {
        type: 'user',
        workspace: { id: 'workspace-id' },
        limits: [
          { type: 'application', applicationId: GRANTED_APPLICATION_ID },
        ],
      } as unknown as WorkspaceAuthContext,
    });

    expect(errors).toHaveLength(1);
  });

  it('allows a human actor that is not acting for the granted application', () => {
    expect(
      getErrors({
        authContext: {
          type: 'user',
          workspace: { id: 'workspace-id' },
        } as unknown as WorkspaceAuthContext,
      }),
    ).toEqual([]);
  });

  it('ignores a role that is not an application grant', () => {
    expect(getErrors({ roleTargetUniversalIdentifiers: [] })).toEqual([]);
  });

  it('does not run during a system build (app install / upgrade)', () => {
    expect(getErrors({ isSystemBuild: true })).toEqual([]);
  });
});
