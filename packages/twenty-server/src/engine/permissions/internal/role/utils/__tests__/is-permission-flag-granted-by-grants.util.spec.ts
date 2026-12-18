import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { type ApplicationGrants } from 'src/engine/permissions/role/types/application-grants.type';
import { type PermissionFlagGrants } from 'src/engine/permissions/role/types/permission-flag-grants.type';
import { isPermissionFlagGrantedByGrants } from 'src/engine/permissions/role/utils/is-permission-flag-granted-by-grants.util';

const EXA_APPLICATION_UNIVERSAL_IDENTIFIER = 'exa-application';

const EXA_TOOL_FLAG = {
  universalIdentifier: 'exa-web-search-flag',
  permissionType: 'tool' as const,
  applicationUniversalIdentifier: EXA_APPLICATION_UNIVERSAL_IDENTIFIER,
};

const EXA_SETTINGS_FLAG = {
  universalIdentifier: 'exa-settings-flag',
  permissionType: 'settings' as const,
  applicationUniversalIdentifier: EXA_APPLICATION_UNIVERSAL_IDENTIFIER,
};

const TWENTY_TOOL_FLAG = {
  universalIdentifier: 'twenty-tool-flag',
  permissionType: 'tool' as const,
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
};

const TWENTY_SETTINGS_FLAG = {
  universalIdentifier: 'twenty-settings-flag',
  permissionType: 'settings' as const,
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
};

const NO_FLAG_GRANTS: PermissionFlagGrants = {
  canUpdateAllSettings: false,
  canAccessAllTools: false,
  permissionFlagUniversalIdentifiers: [],
};

const NO_APPLICATION_GRANTS: ApplicationGrants = {
  canAccessAllApplications: false,
  applicationPermissions: [],
};

const ALL_ROLE_WIDE_FLAG_GRANTS: PermissionFlagGrants = {
  ...NO_FLAG_GRANTS,
  canUpdateAllSettings: true,
  canAccessAllTools: true,
};

const buildExaApplicationGrants = ({
  canAccessAllApplications = false,
  canAccessApplication,
  canAccessAllPermissionFlags,
}: {
  canAccessAllApplications?: boolean;
  canAccessApplication: boolean;
  canAccessAllPermissionFlags: boolean;
}): ApplicationGrants => ({
  canAccessAllApplications,
  applicationPermissions: [
    {
      applicationUniversalIdentifier: EXA_APPLICATION_UNIVERSAL_IDENTIFIER,
      canAccessApplication,
      canAccessAllPermissionFlags,
    },
  ],
});

describe('isPermissionFlagGrantedByGrants', () => {
  describe('on a Twenty flag', () => {
    it('grants it through the role-wide switch of its type', () => {
      expect(
        isPermissionFlagGrantedByGrants({
          permissionFlagGrants: { ...NO_FLAG_GRANTS, canAccessAllTools: true },
          applicationGrants: NO_APPLICATION_GRANTS,
          permissionFlag: TWENTY_TOOL_FLAG,
        }),
      ).toBe(true);
      expect(
        isPermissionFlagGrantedByGrants({
          permissionFlagGrants: { ...NO_FLAG_GRANTS, canAccessAllTools: true },
          applicationGrants: NO_APPLICATION_GRANTS,
          permissionFlag: TWENTY_SETTINGS_FLAG,
        }),
      ).toBe(false);
    });

    it('ignores canAccessAllApplications', () => {
      expect(
        isPermissionFlagGrantedByGrants({
          permissionFlagGrants: NO_FLAG_GRANTS,
          applicationGrants: {
            ...NO_APPLICATION_GRANTS,
            canAccessAllApplications: true,
          },
          permissionFlag: TWENTY_TOOL_FLAG,
        }),
      ).toBe(false);
    });
  });

  describe('on an application flag', () => {
    it('never grants it through the role-wide switches', () => {
      for (const permissionFlag of [EXA_TOOL_FLAG, EXA_SETTINGS_FLAG]) {
        expect(
          isPermissionFlagGrantedByGrants({
            permissionFlagGrants: ALL_ROLE_WIDE_FLAG_GRANTS,
            applicationGrants: NO_APPLICATION_GRANTS,
            permissionFlag,
          }),
        ).toBe(false);
      }
    });

    it('grants it when listed explicitly', () => {
      expect(
        isPermissionFlagGrantedByGrants({
          permissionFlagGrants: {
            ...NO_FLAG_GRANTS,
            permissionFlagUniversalIdentifiers: [
              EXA_TOOL_FLAG.universalIdentifier,
            ],
          },
          applicationGrants: buildExaApplicationGrants({
            canAccessApplication: false,
            canAccessAllPermissionFlags: false,
          }),
          permissionFlag: EXA_TOOL_FLAG,
        }),
      ).toBe(true);
    });

    it('grants it through canAccessAllApplications when the application has no entry', () => {
      expect(
        isPermissionFlagGrantedByGrants({
          permissionFlagGrants: NO_FLAG_GRANTS,
          applicationGrants: {
            ...NO_APPLICATION_GRANTS,
            canAccessAllApplications: true,
          },
          permissionFlag: EXA_SETTINGS_FLAG,
        }),
      ).toBe(true);
    });

    it('lets the entry take precedence over canAccessAllApplications', () => {
      expect(
        isPermissionFlagGrantedByGrants({
          permissionFlagGrants: NO_FLAG_GRANTS,
          applicationGrants: buildExaApplicationGrants({
            canAccessAllApplications: true,
            canAccessApplication: true,
            canAccessAllPermissionFlags: false,
          }),
          permissionFlag: EXA_TOOL_FLAG,
        }),
      ).toBe(false);
      expect(
        isPermissionFlagGrantedByGrants({
          permissionFlagGrants: NO_FLAG_GRANTS,
          applicationGrants: buildExaApplicationGrants({
            canAccessAllApplications: false,
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          }),
          permissionFlag: EXA_TOOL_FLAG,
        }),
      ).toBe(true);
    });

    it('does not grant it through an entry that turns the application off', () => {
      expect(
        isPermissionFlagGrantedByGrants({
          permissionFlagGrants: NO_FLAG_GRANTS,
          applicationGrants: buildExaApplicationGrants({
            canAccessAllApplications: true,
            canAccessApplication: false,
            canAccessAllPermissionFlags: true,
          }),
          permissionFlag: EXA_TOOL_FLAG,
        }),
      ).toBe(false);
    });
  });
});
