import { CheckRecordAccessTool } from 'src/engine/metadata-modules/role/tools/check-record-access.tool';
import { type AccessGroupPropagationProgressReadService } from 'src/engine/permissions/access-group-propagation-progress-read.service';
import { type PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { type RecordFieldPermissionsReadService } from 'src/engine/permissions/record-field-permissions-read.service';
import { type RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';
import { type RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

jest.mock(
  'src/engine/permissions/access-group-propagation-progress-read.service',
  () => ({}),
);
jest.mock(
  'src/engine/permissions/principal-permissions-read.service',
  () => ({}),
);
jest.mock(
  'src/engine/permissions/record-field-permissions-read.service',
  () => ({}),
);
jest.mock('src/engine/permissions/record-permissions-read.service', () => ({}));
jest.mock('src/engine/permissions/role-permissions.service', () => ({}));
jest.mock(
  'src/engine/workspace-cache/services/workspace-cache.service',
  () => ({}),
);

const checkAccess = (recordIds: string[], isInProgress = false) => {
  const tool = new CheckRecordAccessTool(
    {
      getOrRecompute: async () => ({
        flatWorkspaceMemberMaps: {
          byId: { member: { id: 'member', userId: 'user' } },
          userWorkspaceIdByUserId: { user: 'user-workspace' },
        },
        flatObjectMetadataMaps: {
          byUniversalIdentifier: {
            company: {
              id: 'company',
              nameSingular: 'company',
              namePlural: 'companies',
            },
          },
        },
      }),
    } as unknown as WorkspaceCacheService,
    {
      resolvePermissionsPrincipals: async () => ({}),
    } as unknown as PrincipalPermissionsReadService,
    { findRoleIds: async () => [] } as unknown as RolePermissionsService,
    {
      findRecordsActions: async () =>
        new Map([
          ['readable', { canRead: true, canUpdate: false }],
          ['editable', { canRead: true, canUpdate: true }],
        ]),
    } as unknown as RecordPermissionsReadService,
    {
      findUnreadableFields: async () => [],
      findUneditableFields: async () => [],
      findRecordUnreadableFieldMetadataIdsByRecordId: async () => new Map(),
    } as unknown as RecordFieldPermissionsReadService,
    {
      findProgress: async () => ({ isInProgress }),
    } as unknown as AccessGroupPropagationProgressReadService,
  );

  return tool.execute({
    input: { workspaceMemberId: 'member', objectName: 'company', recordIds },
    context: { workspaceId: 'workspace' },
  });
};

describe('CheckRecordAccessTool', () => {
  it('counts unique records and suggests scoped alternatives for read-only access', async () => {
    const { result } = await checkAccess([
      'readable',
      'readable',
      'editable',
      'missing',
    ]);

    expect(result).toMatchObject({
      recordAccessSummary: {
        checkedRecordCount: 3,
        readableRecordCount: 2,
        updatableRecordCount: 1,
        updateGuidance: expect.stringMatching(
          /Only some records.*READ_WRITE.*confirmation/,
        ),
      },
    });
  });

  it('distinguishes record shares from object-scoped access when all are read-only', async () => {
    const { message, result } = await checkAccess(['readable']);

    expect(message).toContain(
      '1 of 1 record readable by this member, 0 updatable',
    );
    expect(result).toHaveProperty(
      'recordAccessSummary.updateGuidance',
      expect.stringMatching(
        /READ_WRITE.*dedicated role granting Update on company.*shared role affects all holders.*confirmation/,
      ),
    );
  });

  it('does not suggest extra permissions for editable or unknown records', async () => {
    const { result } = await checkAccess(['editable', 'missing']);

    expect(result).toHaveProperty('recordAccessSummary', {
      checkedRecordCount: 2,
      readableRecordCount: 1,
      updatableRecordCount: 1,
    });
  });

  it('defers recommendations while access is being recomputed', async () => {
    const { result } = await checkAccess(['readable'], true);

    expect(result).toHaveProperty(
      'recordAccessSummary.updateGuidance',
      expect.stringContaining('Recheck'),
    );
    expect(result).not.toHaveProperty(
      'recordAccessSummary.updateGuidance',
      expect.stringContaining('READ_WRITE'),
    );
  });
});
