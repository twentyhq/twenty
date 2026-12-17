import { getApplicationGrantRoleUniversalIdentifier } from 'twenty-shared/application';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';
import { validateRoleUniversalIdentifierIsNotReserved } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-role-universal-identifier-is-not-reserved.util';

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '3f1a0c52-7d6e-4b8a-9c21-5e4f6a7b8c9d';

const callerApplication = {
  id: 'b2f6c1d4-1a2b-4c3d-8e4f-5a6b7c8d9e0f',
  universalIdentifier: '7c9e2a14-3b5d-4f6a-8b7c-9d0e1f2a3b4c',
} as FlatApplication;

const otherApplication = {
  id: 'c3a7d2e5-2b3c-4d4e-9f5a-6b7c8d9e0f1a',
  universalIdentifier: '8d0f3b25-4c6e-4a7b-9c8d-0e1f2a3b4c5d',
} as FlatApplication;

const REGISTERED_APPLICATION_UNIVERSAL_IDENTIFIER =
  'a4b8e3f6-3c4d-4e5f-8a6b-7c8d9e0f1a2b';

const UNREGISTERED_APPLICATION_UNIVERSAL_IDENTIFIER =
  'b5c9f4a7-4d5e-4f6a-9b7c-8d9e0f1a2b3c';

const getGrantRoleUniversalIdentifierOf = (
  grantedApplicationUniversalIdentifier: string,
) =>
  getApplicationGrantRoleUniversalIdentifier({
    grantedApplicationUniversalIdentifier,
    workspaceCustomApplicationUniversalIdentifier:
      WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  });

const buildOptions: Pick<
  WorkspaceMigrationValidationBuildOptions,
  | 'workspaceCustomApplicationUniversalIdentifier'
  | 'flatApplicationMaps'
  | 'registeredApplicationGrantRoleUniversalIdentifiers'
> = {
  workspaceCustomApplicationUniversalIdentifier:
    WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  flatApplicationMaps: {
    byId: {
      [callerApplication.id]: callerApplication,
      [otherApplication.id]: otherApplication,
    },
    idByUniversalIdentifier: {
      [callerApplication.universalIdentifier]: callerApplication.id,
      [otherApplication.universalIdentifier]: otherApplication.id,
    },
  },
  registeredApplicationGrantRoleUniversalIdentifiers: new Set(
    [
      callerApplication.universalIdentifier,
      otherApplication.universalIdentifier,
      REGISTERED_APPLICATION_UNIVERSAL_IDENTIFIER,
    ].map(getGrantRoleUniversalIdentifierOf),
  ),
};

const getBaseAccessRoleUniversalIdentifierOf = (
  flatApplication: FlatApplication,
) =>
  getPrincipalBaseAccessRoleUniversalIdentifier({
    principal: { type: 'application', applicationId: flatApplication.id },
  });

const RESERVED_UNIVERSAL_IDENTIFIERS = [
  {
    title: 'its own base access role',
    universalIdentifier:
      getBaseAccessRoleUniversalIdentifierOf(callerApplication),
  },
  {
    title: 'its own grant role',
    universalIdentifier: getGrantRoleUniversalIdentifierOf(
      callerApplication.universalIdentifier,
    ),
  },
  {
    title: 'the API keys base access role',
    universalIdentifier: getPrincipalBaseAccessRoleUniversalIdentifier({
      principal: { type: 'apiKeys' },
    }),
  },
  {
    title: 'another application base access role',
    universalIdentifier:
      getBaseAccessRoleUniversalIdentifierOf(otherApplication),
  },
  {
    title: 'another application grant role',
    universalIdentifier: getGrantRoleUniversalIdentifierOf(
      otherApplication.universalIdentifier,
    ),
  },
  {
    title: 'a registered but not installed application grant role',
    universalIdentifier: getGrantRoleUniversalIdentifierOf(
      REGISTERED_APPLICATION_UNIVERSAL_IDENTIFIER,
    ),
  },
];

const UNRESERVED_UNIVERSAL_IDENTIFIERS = [
  {
    title: 'an unregistered application grant role',
    universalIdentifier: getGrantRoleUniversalIdentifierOf(
      UNREGISTERED_APPLICATION_UNIVERSAL_IDENTIFIER,
    ),
  },
  {
    title: 'an unrelated',
    universalIdentifier: '9e1a4c36-5d7f-4b8c-8d9e-1f2a3b4c5d6e',
  },
];

describe('validateRoleUniversalIdentifierIsNotReserved', () => {
  it.each(RESERVED_UNIVERSAL_IDENTIFIERS)(
    'should refuse an application role at $title identifier',
    ({ universalIdentifier }) => {
      expect(
        validateRoleUniversalIdentifierIsNotReserved({
          flatRole: {
            universalIdentifier,
            applicationUniversalIdentifier:
              callerApplication.universalIdentifier,
          },
          buildOptions,
        }),
      ).toEqual([
        expect.objectContaining({
          code: PermissionsExceptionCode.ROLE_UNIVERSAL_IDENTIFIER_RESERVED,
        }),
      ]);
    },
  );

  it.each(RESERVED_UNIVERSAL_IDENTIFIERS)(
    'should accept a workspace custom application role at $title identifier',
    ({ universalIdentifier }) => {
      expect(
        validateRoleUniversalIdentifierIsNotReserved({
          flatRole: {
            universalIdentifier,
            applicationUniversalIdentifier:
              WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
          },
          buildOptions,
        }),
      ).toEqual([]);
    },
  );

  it.each(UNRESERVED_UNIVERSAL_IDENTIFIERS)(
    'should accept an application role at $title identifier',
    ({ universalIdentifier }) => {
      expect(
        validateRoleUniversalIdentifierIsNotReserved({
          flatRole: {
            universalIdentifier,
            applicationUniversalIdentifier:
              callerApplication.universalIdentifier,
          },
          buildOptions,
        }),
      ).toEqual([]);
    },
  );
});
