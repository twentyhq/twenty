import { SystemPermissionFlag as SharedSystemPermissionFlag } from 'twenty-shared/constants';

import {
  RowLevelPermissionPredicateOperand,
  SystemPermissionFlag,
  defineRole,
} from '@/sdk/define';

describe('defineRole', () => {
  const validConfig = {
    universalIdentifier: 'b648f87b-1d26-4961-b974-0908fd991061',
    label: 'App User',
    description: 'Standard user role',
  };

  it('should return successful validation result when valid', () => {
    const result = defineRole(validConfig);

    expect(result.success).toBe(true);
    expect(result.config).toEqual(validConfig);
    expect(result.errors).toEqual([]);
  });

  it('writes an inbox grant under its current key', () => {
    const role = defineRole({
      ...validConfig,
      canAccessAllInboxChannels: true,
    });

    expect(role.success).toBe(true);
    expect(role.config).toStrictEqual({
      ...validConfig,
      canAccessAllInboxChannels: true,
    });
    expect(role.warnings).toEqual([]);
  });

  it('warns about the deprecated inbox key and leaves it for the server to read', () => {
    const role = defineRole({
      ...validConfig,
      canAccessAllAgentChatChannels: true,
    });

    expect(role.success).toBe(true);
    expect(role.config).toStrictEqual({
      ...validConfig,
      canAccessAllAgentChatChannels: true,
    });
    expect(role.warnings).toEqual([
      'canAccessAllAgentChatChannels is deprecated. Use canAccessAllInboxChannels instead.',
    ]);
  });

  it('should pass through all optional fields', () => {
    const config = {
      ...validConfig,
      icon: 'IconUser',
      canReadAllObjectRecords: true,
      canUpdateAllObjectRecords: false,
      canSoftDeleteAllObjectRecords: false,
      canDestroyAllObjectRecords: false,
    };

    const result = defineRole(config);

    expect(result.success).toBe(true);
    expect(result.config?.icon).toBe('IconUser');
    expect(result.config?.canReadAllObjectRecords).toBe(true);
  });

  it('should accept permissionFlagUniversalIdentifiers', () => {
    const config = {
      ...validConfig,
      permissionFlagUniversalIdentifiers: [
        SystemPermissionFlag.UPLOAD_FILE,
        SystemPermissionFlag.DOWNLOAD_FILE,
      ],
    };

    const result = defineRole(config);

    expect(result.success).toBe(true);
    expect(result.config?.permissionFlagUniversalIdentifiers).toHaveLength(2);
  });

  it('should list a permission flag once when it is listed twice', () => {
    const result = defineRole({
      ...validConfig,
      permissionFlagUniversalIdentifiers: [
        SystemPermissionFlag.UPLOAD_FILE,
        SystemPermissionFlag.UPLOAD_FILE,
      ],
    });

    expect(result.success).toBe(true);
    expect(result.config.permissionFlagUniversalIdentifiers).toEqual([
      SystemPermissionFlag.UPLOAD_FILE,
    ]);
  });

  it.each([
    ['CONNECTED_ACCOUNTS', 'USER_APPS'],
    ['APPLICATIONS', 'WORKSPACE_APPS'],
  ] as const)(
    'should list a flag once when deprecated %s is listed with %s',
    (deprecatedName, replacementName) => {
      const result = defineRole({
        ...validConfig,
        permissionFlagUniversalIdentifiers: [
          SystemPermissionFlag[replacementName],
          SystemPermissionFlag[deprecatedName],
        ],
      });

      expect(result.success).toBe(true);
      expect(result.config.permissionFlagUniversalIdentifiers).toEqual([
        SystemPermissionFlag[replacementName],
      ]);
    },
  );

  it('should keep a role listing every SystemPermissionFlag value valid', () => {
    const result = defineRole({
      ...validConfig,
      permissionFlagUniversalIdentifiers: Object.values(SystemPermissionFlag),
    });

    expect(result.success).toBe(true);
    expect(
      [...(result.config.permissionFlagUniversalIdentifiers ?? [])].sort(),
    ).toEqual(Object.values(SharedSystemPermissionFlag).sort());
  });

  it('should return error when universalIdentifier is missing', () => {
    const config = {
      label: 'App User',
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain('Role must have a universalIdentifier');
  });

  it('should return error when label is missing', () => {
    const config = {
      universalIdentifier: 'b648f87b-1d26-4961-b974-0908fd991061',
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain('Role must have a label');
  });

  it('should return error when objectPermission has no objectUniversalIdentifier', () => {
    const config = {
      ...validConfig,
      objectPermissions: [
        {
          canReadObjectRecords: true,
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Object permission must have an objectUniversalIdentifier',
    );
  });

  it('should accept applicationPermissions', () => {
    const applicationPermissions = [
      {
        applicationUniversalIdentifier: '0b5c4a52-1d8a-4b8b-9d0f-6c1f1f6a2b3c',
        canAccessApplication: true,
        canAccessAllPermissionFlags: false,
      },
    ];

    const result = defineRole({ ...validConfig, applicationPermissions });

    expect(result.success).toBe(true);
    expect(result.config?.applicationPermissions).toEqual(
      applicationPermissions,
    );
  });

  it('should return error when two application permissions name the same application', () => {
    const applicationUniversalIdentifier =
      '0b5c4a52-1d8a-4b8b-9d0f-6c1f1f6a2b3c';

    const result = defineRole({
      ...validConfig,
      applicationPermissions: [
        {
          applicationUniversalIdentifier,
          canAccessApplication: true,
          canAccessAllPermissionFlags: false,
        },
        {
          applicationUniversalIdentifier,
          canAccessApplication: false,
          canAccessAllPermissionFlags: false,
        },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      `Duplicate application permission for "${applicationUniversalIdentifier}"`,
    );
  });

  it('should return error when fieldPermission has no objectUniversalIdentifier', () => {
    const config = {
      ...validConfig,
      fieldPermissions: [
        {
          fieldUniversalIdentifier: 'dd14cab4-0829-4475-a794-d0d4959161e6',
          canReadFieldValue: true,
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Field permission must have an objectUniversalIdentifier',
    );
  });

  it('should return error when fieldPermission has no fieldUniversalIdentifier', () => {
    const config = {
      ...validConfig,
      fieldPermissions: [
        {
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
          canReadFieldValue: true,
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Field permission must have a fieldUniversalIdentifier',
    );
  });

  it('should accept row level permission predicates', () => {
    const config = {
      ...validConfig,
      rowLevelPermissionPredicates: [
        {
          universalIdentifier: '22222222-0000-4000-8000-000000000000',
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
          fieldUniversalIdentifier: 'dd14cab4-0829-4475-a794-d0d4959161e6',
          operand: 'IS',
          workspaceMemberFieldUniversalIdentifier:
            'b1c2d3e4-0829-4475-a794-d0d4959161e6',
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('should accept a predicate reading member values through a filtered relation of the workspace member', () => {
    const result = defineRole({
      ...validConfig,
      recordsPermissions: {
        objects: [
          {
            objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
            rowLevelRecordsPermissions: [
              {
                universalIdentifier: '33333333-0000-4000-8000-000000000000',
                canReadRecords: true,
                predicates: [
                  {
                    universalIdentifier: '22222222-0000-4000-8000-000000000000',
                    fieldUniversalIdentifier:
                      'dd14cab4-0829-4475-a794-d0d4959161e6',
                    operand: RowLevelPermissionPredicateOperand.IS,
                    workspaceMemberFieldUniversalIdentifier:
                      'b1c2d3e4-0829-4475-a794-d0d4959161e6',
                    workspaceMemberRelationFieldUniversalIdentifier:
                      'c2d3e4f5-0829-4475-a794-d0d4959161e6',
                    workspaceMemberRelationFilterFieldUniversalIdentifier:
                      'd3e4f5a6-0829-4475-a794-d0d4959161e6',
                    workspaceMemberRelationFilterValues: ['CONFIRMED'],
                  },
                ],
              },
            ],
          },
        ],
      },
    });

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('should return error when predicate has no universalIdentifier', () => {
    const config = {
      ...validConfig,
      rowLevelPermissionPredicates: [
        {
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
          fieldUniversalIdentifier: 'dd14cab4-0829-4475-a794-d0d4959161e6',
          operand: 'IS',
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Row level permission predicate must have a universalIdentifier',
    );
  });

  it('should return error when two predicates share a universalIdentifier', () => {
    const config = {
      ...validConfig,
      rowLevelPermissionPredicates: [
        {
          universalIdentifier: '22222222-0000-4000-8000-000000000000',
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
          fieldUniversalIdentifier: 'dd14cab4-0829-4475-a794-d0d4959161e6',
          operand: 'IS',
        },
        {
          universalIdentifier: '22222222-0000-4000-8000-000000000000',
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
          fieldUniversalIdentifier: 'dd14cab4-0829-4475-a794-d0d4959161e6',
          operand: 'IS_NOT',
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Duplicate row level permission predicate universalIdentifier "22222222-0000-4000-8000-000000000000"',
    );
  });

  it('should return error when predicate has no objectUniversalIdentifier', () => {
    const config = {
      ...validConfig,
      rowLevelPermissionPredicates: [
        {
          universalIdentifier: '22222222-0000-4000-8000-000000000000',
          fieldUniversalIdentifier: 'dd14cab4-0829-4475-a794-d0d4959161e6',
          operand: 'IS',
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Row level permission predicate must have an objectUniversalIdentifier',
    );
  });

  it('should return error when predicate has no fieldUniversalIdentifier', () => {
    const config = {
      ...validConfig,
      rowLevelPermissionPredicates: [
        {
          universalIdentifier: '22222222-0000-4000-8000-000000000000',
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
          operand: 'IS',
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Row level permission predicate must have a fieldUniversalIdentifier',
    );
  });

  it('should return error when predicate has no operand', () => {
    const config = {
      ...validConfig,
      rowLevelPermissionPredicates: [
        {
          universalIdentifier: '22222222-0000-4000-8000-000000000000',
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
          fieldUniversalIdentifier: 'dd14cab4-0829-4475-a794-d0d4959161e6',
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Row level permission predicate must have an operand',
    );
  });

  it('should return error when predicate references an unknown predicate group', () => {
    const config = {
      ...validConfig,
      rowLevelPermissionPredicates: [
        {
          universalIdentifier: '22222222-0000-4000-8000-000000000000',
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
          fieldUniversalIdentifier: 'dd14cab4-0829-4475-a794-d0d4959161e6',
          operand: 'IS',
          predicateGroupUniversalIdentifier:
            '00000000-0000-4000-8000-000000000000',
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Row level permission predicate references unknown predicate group "00000000-0000-4000-8000-000000000000"',
    );
  });

  it('should accept a predicate referencing a declared predicate group', () => {
    const config = {
      ...validConfig,
      rowLevelPermissionPredicateGroups: [
        {
          universalIdentifier: '11111111-0000-4000-8000-000000000000',
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
          logicalOperator: 'OR',
        },
      ],
      rowLevelPermissionPredicates: [
        {
          universalIdentifier: '22222222-0000-4000-8000-000000000000',
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
          fieldUniversalIdentifier: 'dd14cab4-0829-4475-a794-d0d4959161e6',
          operand: 'IS',
          predicateGroupUniversalIdentifier:
            '11111111-0000-4000-8000-000000000000',
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('should return error when predicate group has no logicalOperator', () => {
    const config = {
      ...validConfig,
      rowLevelPermissionPredicateGroups: [
        {
          universalIdentifier: '11111111-0000-4000-8000-000000000000',
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Row level permission predicate group must have a logicalOperator',
    );
  });

  it('should return error when two predicate groups share a universalIdentifier', () => {
    const config = {
      ...validConfig,
      rowLevelPermissionPredicateGroups: [
        {
          universalIdentifier: '11111111-0000-4000-8000-000000000000',
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
          logicalOperator: 'AND',
        },
        {
          universalIdentifier: '11111111-0000-4000-8000-000000000000',
          objectUniversalIdentifier: '38339ab2-f00b-416c-8ee0-806b48caca18',
          logicalOperator: 'OR',
        },
      ],
    };

    const result = defineRole(config as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Duplicate row level permission predicate group universalIdentifier "11111111-0000-4000-8000-000000000000"',
    );
  });

  it('should return error when recordsPermissions is mixed with a deprecated grant property', () => {
    const result = defineRole({
      ...validConfig,
      canReadAllObjectRecords: true,
      recordsPermissions: { canUpdateAllRecords: true },
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Role declares recordsPermissions together with the deprecated properties canReadAllObjectRecords. Move them into recordsPermissions.',
    );
  });
});
