import { type LegacyCompliantRoleManifest } from '@/application/roleManifestType';
import { getRoleManifestGrantsNotCoveredBy } from '@/application/utils/getRoleManifestGrantsNotCoveredBy';
import { SystemPermissionFlag } from '@/constants';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from '@/types';

const PERSON = 'object-person';
const COMPANY = 'object-company';
const EMAIL_FIELD = 'field-email';
const APPLICATION = 'application';
const OTHER_APPLICATION = 'other-application';
const APP_FLAG = 'application-flag';
const NO_APPLICATION_PERMISSION_FLAGS = {
  applicationUniversalIdentifier: APPLICATION,
  applicationPermissionFlags: [],
};

const buildRole = (
  overrides: Partial<LegacyCompliantRoleManifest> = {},
): LegacyCompliantRoleManifest => ({
  universalIdentifier: 'role',
  label: 'Role',
  ...overrides,
});

describe('getRoleManifestGrantsNotCoveredBy', () => {
  it('returns nothing when the superset covers the role', () => {
    const role = buildRole({
      objectPermissions: [
        {
          objectUniversalIdentifier: PERSON,
          canReadObjectRecords: true,
          canUpdateObjectRecords: true,
        },
      ],
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
    });
    const superset = buildRole({
      canReadAllObjectRecords: true,
      objectPermissions: [
        { objectUniversalIdentifier: PERSON, canUpdateObjectRecords: true },
      ],
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
    });

    expect(
      getRoleManifestGrantsNotCoveredBy({
        role,
        superset,
        ...NO_APPLICATION_PERMISSION_FLAGS,
      }),
    ).toEqual([]);
  });

  it('reports role-level flags the superset lacks', () => {
    const role = buildRole({
      canReadAllObjectRecords: true,
      canUpdateAllObjectRecords: true,
      canUpdateAllSettings: true,
      canAccessAllTools: true,
    });
    const superset = buildRole({ canReadAllObjectRecords: true });

    expect(
      getRoleManifestGrantsNotCoveredBy({
        role,
        superset,
        ...NO_APPLICATION_PERMISSION_FLAGS,
      }),
    ).toEqual([
      { type: 'ALL_OBJECT_RECORDS', action: 'canUpdateObjectRecords' },
      { type: 'ALL_SETTINGS' },
      { type: 'ALL_TOOLS' },
    ]);
  });

  it('reports per-object actions the superset lacks', () => {
    const role = buildRole({
      objectPermissions: [
        {
          objectUniversalIdentifier: PERSON,
          canReadObjectRecords: true,
          canSoftDeleteObjectRecords: true,
        },
        { objectUniversalIdentifier: COMPANY, canReadObjectRecords: true },
      ],
    });
    const superset = buildRole({
      objectPermissions: [
        { objectUniversalIdentifier: PERSON, canReadObjectRecords: true },
      ],
    });

    expect(
      getRoleManifestGrantsNotCoveredBy({
        role,
        superset,
        ...NO_APPLICATION_PERMISSION_FLAGS,
      }),
    ).toEqual([
      {
        type: 'OBJECT_RECORDS',
        objectUniversalIdentifier: PERSON,
        action: 'canSoftDeleteObjectRecords',
      },
      {
        type: 'OBJECT_RECORDS',
        objectUniversalIdentifier: COMPANY,
        action: 'canReadObjectRecords',
      },
    ]);
  });

  it('reports an object the superset denies while the role reaches it through a role-level flag', () => {
    const role = buildRole({ canReadAllObjectRecords: true });
    const superset = buildRole({
      canReadAllObjectRecords: true,
      objectPermissions: [
        { objectUniversalIdentifier: PERSON, canReadObjectRecords: false },
      ],
    });

    expect(
      getRoleManifestGrantsNotCoveredBy({
        role,
        superset,
        ...NO_APPLICATION_PERMISSION_FLAGS,
      }),
    ).toEqual([
      {
        type: 'OBJECT_RECORDS',
        objectUniversalIdentifier: PERSON,
        action: 'canReadObjectRecords',
      },
    ]);
  });

  it('covers a Twenty flag only through the role-wide switch of its type', () => {
    const role = buildRole({
      permissionFlagUniversalIdentifiers: [
        SystemPermissionFlag.AI,
        SystemPermissionFlag.DATA_MODEL,
      ],
    });

    expect(
      getRoleManifestGrantsNotCoveredBy({
        role,
        superset: buildRole({
          canAccessAllTools: true,
          canUpdateAllSettings: true,
        }),
        ...NO_APPLICATION_PERMISSION_FLAGS,
      }),
    ).toEqual([]);

    expect(
      getRoleManifestGrantsNotCoveredBy({
        role,
        superset: buildRole({ canAccessAllTools: true }),
        ...NO_APPLICATION_PERMISSION_FLAGS,
      }),
    ).toEqual([
      {
        type: 'PERMISSION_FLAG',
        permissionFlagUniversalIdentifier: SystemPermissionFlag.DATA_MODEL,
      },
    ]);
  });

  it('never covers a flag of the application through the role-wide switches', () => {
    expect(
      getRoleManifestGrantsNotCoveredBy({
        role: buildRole({ permissionFlagUniversalIdentifiers: [APP_FLAG] }),
        superset: buildRole({
          canAccessAllTools: true,
          canUpdateAllSettings: true,
        }),
        applicationUniversalIdentifier: APPLICATION,
        applicationPermissionFlags: [{ universalIdentifier: APP_FLAG }],
      }),
    ).toEqual([
      { type: 'PERMISSION_FLAG', permissionFlagUniversalIdentifier: APP_FLAG },
    ]);
  });

  it.each([
    {
      title: 'an explicit flag',
      superset: buildRole({ permissionFlagUniversalIdentifiers: [APP_FLAG] }),
    },
    {
      title: 'every flag of the application',
      superset: buildRole({
        applicationPermissions: [
          {
            applicationUniversalIdentifier: APPLICATION,
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          },
        ],
      }),
    },
    {
      title: 'access to all applications',
      superset: buildRole({ canAccessAllApplications: true }),
    },
  ])('covers a flag of the application through $title', ({ superset }) => {
    expect(
      getRoleManifestGrantsNotCoveredBy({
        role: buildRole({ permissionFlagUniversalIdentifiers: [APP_FLAG] }),
        superset,
        applicationUniversalIdentifier: APPLICATION,
        applicationPermissionFlags: [{ universalIdentifier: APP_FLAG }],
      }),
    ).toEqual([]);
  });

  it('lets an application entry override access to all applications', () => {
    expect(
      getRoleManifestGrantsNotCoveredBy({
        role: buildRole({ permissionFlagUniversalIdentifiers: [APP_FLAG] }),
        superset: buildRole({
          canAccessAllApplications: true,
          applicationPermissions: [
            {
              applicationUniversalIdentifier: APPLICATION,
              canAccessApplication: true,
              canAccessAllPermissionFlags: false,
            },
          ],
        }),
        applicationUniversalIdentifier: APPLICATION,
        applicationPermissionFlags: [{ universalIdentifier: APP_FLAG }],
      }),
    ).toEqual([
      { type: 'PERMISSION_FLAG', permissionFlagUniversalIdentifier: APP_FLAG },
    ]);
  });

  it('reports application access the superset does not give', () => {
    expect(
      getRoleManifestGrantsNotCoveredBy({
        role: buildRole({
          canAccessAllApplications: true,
          applicationPermissions: [
            {
              applicationUniversalIdentifier: OTHER_APPLICATION,
              canAccessApplication: true,
              canAccessAllPermissionFlags: true,
            },
          ],
        }),
        superset: buildRole({
          applicationPermissions: [
            {
              applicationUniversalIdentifier: OTHER_APPLICATION,
              canAccessApplication: true,
            },
          ],
        }),
        ...NO_APPLICATION_PERMISSION_FLAGS,
      }),
    ).toEqual([
      { type: 'ALL_APPLICATIONS' },
      {
        type: 'APPLICATION',
        applicationUniversalIdentifier: OTHER_APPLICATION,
        action: 'canAccessAllPermissionFlags',
      },
    ]);
  });

  it('accepts an application the superset reaches through access to all applications', () => {
    expect(
      getRoleManifestGrantsNotCoveredBy({
        role: buildRole({
          applicationPermissions: [
            {
              applicationUniversalIdentifier: OTHER_APPLICATION,
              canAccessApplication: true,
            },
          ],
        }),
        superset: buildRole({ canAccessAllApplications: true }),
        ...NO_APPLICATION_PERMISSION_FLAGS,
      }),
    ).toEqual([]);
  });

  it('reports inbox access under either of its names', () => {
    expect(
      getRoleManifestGrantsNotCoveredBy({
        role: buildRole({ canAccessAllAgentChatChannels: true }),
        superset: buildRole(),
        ...NO_APPLICATION_PERMISSION_FLAGS,
      }),
    ).toEqual([{ type: 'ALL_INBOX_CHANNELS' }]);

    expect(
      getRoleManifestGrantsNotCoveredBy({
        role: buildRole({ canAccessAllInboxChannels: true }),
        superset: buildRole({ canAccessAllAgentChatChannels: true }),
        ...NO_APPLICATION_PERMISSION_FLAGS,
      }),
    ).toEqual([]);
  });

  it('reports a field the superset restricts while the role reads it', () => {
    const role = buildRole({
      objectPermissions: [
        {
          objectUniversalIdentifier: PERSON,
          canReadObjectRecords: true,
          canUpdateObjectRecords: true,
        },
      ],
      fieldPermissions: [
        {
          objectUniversalIdentifier: PERSON,
          fieldUniversalIdentifier: EMAIL_FIELD,
          canUpdateFieldValue: false,
        },
      ],
    });
    const superset = buildRole({
      objectPermissions: [
        {
          objectUniversalIdentifier: PERSON,
          canReadObjectRecords: true,
          canUpdateObjectRecords: true,
        },
      ],
      fieldPermissions: [
        {
          objectUniversalIdentifier: PERSON,
          fieldUniversalIdentifier: EMAIL_FIELD,
          canReadFieldValue: false,
          canUpdateFieldValue: false,
        },
      ],
    });

    expect(
      getRoleManifestGrantsNotCoveredBy({
        role,
        superset,
        ...NO_APPLICATION_PERMISSION_FLAGS,
      }),
    ).toEqual([
      {
        type: 'FIELD_VALUE',
        objectUniversalIdentifier: PERSON,
        fieldUniversalIdentifier: EMAIL_FIELD,
        action: 'canReadFieldValue',
      },
    ]);
  });

  describe('row-level restrictions', () => {
    const readablePerson = {
      objectUniversalIdentifier: PERSON,
      canReadObjectRecords: true,
    };

    const buildRestrictedRole = ({
      universalIdentifier,
      operand,
      logicalOperator = RowLevelPermissionPredicateGroupLogicalOperator.AND,
      value,
    }: {
      universalIdentifier: string;
      operand: RowLevelPermissionPredicateOperand;
      logicalOperator?: RowLevelPermissionPredicateGroupLogicalOperator;
      value?: string;
    }) =>
      buildRole({
        universalIdentifier,
        objectPermissions: [readablePerson],
        rowLevelPermissionPredicateGroups: [
          {
            universalIdentifier: `${universalIdentifier}-group`,
            objectUniversalIdentifier: PERSON,
            logicalOperator,
          },
        ],
        rowLevelPermissionPredicates: [
          {
            universalIdentifier: `${universalIdentifier}-predicate`,
            objectUniversalIdentifier: PERSON,
            fieldUniversalIdentifier: EMAIL_FIELD,
            operand,
            value,
            predicateGroupUniversalIdentifier: `${universalIdentifier}-group`,
          },
        ],
      });

    const superset = buildRestrictedRole({
      universalIdentifier: 'superset',
      operand: RowLevelPermissionPredicateOperand.IS_NOT_EMPTY,
    });

    it('reports an object the superset narrows while the role reaches it unnarrowed', () => {
      const role = buildRole({ objectPermissions: [readablePerson] });

      expect(
        getRoleManifestGrantsNotCoveredBy({
          role,
          superset,
          ...NO_APPLICATION_PERMISSION_FLAGS,
        }),
      ).toEqual([
        { type: 'ROW_LEVEL_RESTRICTION', objectUniversalIdentifier: PERSON },
      ]);
    });

    it('accepts the same restriction under different identifiers', () => {
      const role = buildRestrictedRole({
        universalIdentifier: 'role',
        operand: RowLevelPermissionPredicateOperand.IS_NOT_EMPTY,
      });

      expect(
        getRoleManifestGrantsNotCoveredBy({
          role,
          superset,
          ...NO_APPLICATION_PERMISSION_FLAGS,
        }),
      ).toEqual([]);
    });

    it('reports a restriction that differs by operand or value', () => {
      const differentOperand = buildRestrictedRole({
        universalIdentifier: 'role',
        operand: RowLevelPermissionPredicateOperand.IS_EMPTY,
      });
      const differentValue = buildRestrictedRole({
        universalIdentifier: 'role',
        operand: RowLevelPermissionPredicateOperand.IS_NOT_EMPTY,
        value: 'x',
      });

      for (const role of [differentOperand, differentValue]) {
        expect(
          getRoleManifestGrantsNotCoveredBy({
            role,
            superset,
            ...NO_APPLICATION_PERMISSION_FLAGS,
          }),
        ).toEqual([
          { type: 'ROW_LEVEL_RESTRICTION', objectUniversalIdentifier: PERSON },
        ]);
      }
    });

    it('reports a restriction whose group nests differently', () => {
      const role = buildRestrictedRole({
        universalIdentifier: 'role',
        operand: RowLevelPermissionPredicateOperand.IS_NOT_EMPTY,
        logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.OR,
      });

      expect(
        getRoleManifestGrantsNotCoveredBy({
          role,
          superset,
          ...NO_APPLICATION_PERMISSION_FLAGS,
        }),
      ).toEqual([
        { type: 'ROW_LEVEL_RESTRICTION', objectUniversalIdentifier: PERSON },
      ]);
    });

    it('accepts a role that narrows an object the superset leaves open', () => {
      const role = buildRestrictedRole({
        universalIdentifier: 'role',
        operand: RowLevelPermissionPredicateOperand.IS_NOT_EMPTY,
      });

      expect(
        getRoleManifestGrantsNotCoveredBy({
          role,
          superset: buildRole({ objectPermissions: [readablePerson] }),
          ...NO_APPLICATION_PERMISSION_FLAGS,
        }),
      ).toEqual([]);
    });
  });
});
