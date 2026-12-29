import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { type WorkspaceMigrationBuilderAdditionalCacheDataMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-builder-additional-cache-data-maps.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type UniversalFlatRoleApplication } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-application.type';
import { FlatRoleApplicationValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-role-application-validator.service';

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  'workspace-custom-application';
const AUTHORIZED_APPLICATION_ID = 'authorized-application-id';
const AUTHORIZED_APPLICATION_UNIVERSAL_IDENTIFIER =
  'authorized-application-universal-identifier';
const ROLE_UNIVERSAL_IDENTIFIER = 'sales-role';

const FLAT_ROLE: UniversalFlatRole = {
  universalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
  applicationUniversalIdentifier:
    WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  isEditable: true,
  isSystemSideEffect: false,
  label: 'Sales',
  description: null,
  icon: null,
  canUpdateAllSettings: false,
  canAccessAllTools: false,
  canAccessAllInboxChannels: false,
  canAccessAllApplications: false,
  canReadAllObjectRecords: false,
  canCreateAllObjectRecords: false,
  canUpdateAllObjectRecords: false,
  canSoftDeleteAllObjectRecords: false,
  canDestroyAllObjectRecords: false,
  canBeAssignedToUsers: true,
  canBeAssignedToAgents: false,
  canBeAssignedToApiKeys: false,
  canBeAssignedToApplications: false,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  fieldPermissionUniversalIdentifiers: [],
  rowLevelPermissionRuleUniversalIdentifiers: [],
  objectPermissionUniversalIdentifiers: [],
  roleTargetUniversalIdentifiers: [],
  agentChatChannelRoleUniversalIdentifiers: [],
  roleApplicationUniversalIdentifiers: [],
  rolePermissionFlagUniversalIdentifiers: [],
  rowLevelPermissionPredicateUniversalIdentifiers: [],
  rowLevelPermissionPredicateGroupUniversalIdentifiers: [],
};

const AUTHORIZED_FLAT_APPLICATION = {
  id: AUTHORIZED_APPLICATION_ID,
  universalIdentifier: AUTHORIZED_APPLICATION_UNIVERSAL_IDENTIFIER,
  deletedAt: null,
} as FlatApplication;

const buildFlatRoleApplication = (
  universalIdentifier: string,
): UniversalFlatRoleApplication => ({
  universalIdentifier,
  applicationUniversalIdentifier:
    WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  roleUniversalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
  authorizedApplicationUniversalIdentifier:
    AUTHORIZED_APPLICATION_UNIVERSAL_IDENTIFIER,
  canAccessApplication: true,
  canAccessAllPermissionFlags: true,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
});

const buildCreationArgs = ({
  existingFlatRoleApplications = [],
  flatRoles = [FLAT_ROLE],
  flatApplications = [AUTHORIZED_FLAT_APPLICATION],
}: {
  existingFlatRoleApplications?: UniversalFlatRoleApplication[];
  flatRoles?: UniversalFlatRole[];
  flatApplications?: FlatApplication[];
} = {}) => ({
  flatEntityToValidate: buildFlatRoleApplication('role-application-to-create'),
  optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
    flatRoleApplicationMaps: {
      byUniversalIdentifier: Object.fromEntries(
        existingFlatRoleApplications.map((flatRoleApplication) => [
          flatRoleApplication.universalIdentifier,
          flatRoleApplication,
        ]),
      ),
    },
    flatRoleTargetMaps: { byUniversalIdentifier: {} },
    flatRoleMaps: {
      byUniversalIdentifier: Object.fromEntries(
        flatRoles.map((flatRole) => [flatRole.universalIdentifier, flatRole]),
      ),
    },
  },
  additionalCacheDataMaps: {
    featureFlagsMap:
      {} as WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'],
    billingEntitlements: {},
  },
  buildOptions: {
    isSystemBuild: false,
    applicationUniversalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    workspaceCustomApplicationUniversalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    flatApplicationMaps: {
      byId: Object.fromEntries(
        flatApplications.map((flatApplication) => [
          flatApplication.id,
          flatApplication,
        ]),
      ),
      idByUniversalIdentifier: Object.fromEntries(
        flatApplications.map((flatApplication) => [
          flatApplication.universalIdentifier,
          flatApplication.id,
        ]),
      ),
    },
  },
});

describe('FlatRoleApplicationValidatorService', () => {
  const validator = new FlatRoleApplicationValidatorService();

  it('accepts a grant of an installed application on an existing role', () => {
    const { errors } =
      validator.validateFlatRoleApplicationCreation(buildCreationArgs());

    expect(errors).toEqual([]);
  });

  it('rejects a grant on a role that does not exist', () => {
    const { errors } = validator.validateFlatRoleApplicationCreation(
      buildCreationArgs({ flatRoles: [] }),
    );

    expect(errors.map((error) => error.code)).toEqual([
      PermissionsExceptionCode.ROLE_NOT_FOUND,
    ]);
  });

  it('rejects a grant on a role that is not editable', () => {
    const { errors } = validator.validateFlatRoleApplicationCreation(
      buildCreationArgs({ flatRoles: [{ ...FLAT_ROLE, isEditable: false }] }),
    );

    expect(errors.map((error) => error.code)).toEqual([
      PermissionsExceptionCode.ROLE_NOT_EDITABLE,
    ]);
  });

  it('rejects a grant of an application that is not installed', () => {
    const { errors } = validator.validateFlatRoleApplicationCreation(
      buildCreationArgs({ flatApplications: [] }),
    );

    expect(errors.map((error) => error.code)).toEqual([
      PermissionsExceptionCode.INVALID_ARG,
    ]);
  });

  it('rejects a grant of an uninstalled application', () => {
    const { errors } = validator.validateFlatRoleApplicationCreation(
      buildCreationArgs({
        flatApplications: [
          {
            ...AUTHORIZED_FLAT_APPLICATION,
            deletedAt: new Date('2024-01-01T00:00:00.000Z'),
          } as FlatApplication,
        ],
      }),
    );

    expect(errors.map((error) => error.code)).toEqual([
      PermissionsExceptionCode.INVALID_ARG,
    ]);
  });

  it('rejects an entry for the Twenty standard application', () => {
    const twentyStandardFlatApplication = {
      id: 'twenty-standard-application-id',
      universalIdentifier: TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      deletedAt: null,
    } as FlatApplication;
    const creationArgs = buildCreationArgs({
      flatApplications: [twentyStandardFlatApplication],
    });

    const { errors } = validator.validateFlatRoleApplicationCreation({
      ...creationArgs,
      flatEntityToValidate: {
        ...creationArgs.flatEntityToValidate,
        authorizedApplicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      },
    });

    expect(errors.map((error) => error.code)).toEqual([
      PermissionsExceptionCode.INVALID_ARG,
    ]);
  });

  it('accepts an entry granting or denying the workspace custom application, like any application', () => {
    const workspaceCustomFlatApplication = {
      id: 'workspace-custom-application-id',
      universalIdentifier: WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
      deletedAt: null,
    } as FlatApplication;
    const creationArgs = buildCreationArgs({
      flatApplications: [workspaceCustomFlatApplication],
    });
    const validateCustomApplicationEntry = (canAccessApplication: boolean) =>
      validator.validateFlatRoleApplicationCreation({
        ...creationArgs,
        flatEntityToValidate: {
          ...creationArgs.flatEntityToValidate,
          authorizedApplicationUniversalIdentifier:
            WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
          canAccessApplication,
          canAccessAllPermissionFlags: false,
        },
      }).errors;

    expect(validateCustomApplicationEntry(false)).toEqual([]);
    expect(validateCustomApplicationEntry(true)).toEqual([]);
  });
});
