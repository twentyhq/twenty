import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildTeamsConnectedAccountTenantKvKey } from 'src/features/chat/logic-functions/utils/build-teams-connected-account-tenant-kv-key';
import { buildTeamsTenantKvKey } from 'src/features/chat/logic-functions/utils/build-teams-tenant-kv-key';
import { findTeamsTenantIdsHeldByWorkspace } from 'src/features/chat/logic-functions/utils/find-teams-tenant-ids-held-by-workspace';

const { listTeamsConnectionsMock, kvStore } = vi.hoisted(() => ({
  listTeamsConnectionsMock: vi.fn(),
  kvStore: new Map<string, string>(),
}));

vi.mock(
  'src/features/transcripts/logic-functions/utils/list-teams-connections',
  () => ({ listTeamsConnections: listTeamsConnectionsMock }),
);

vi.mock('twenty-sdk/logic-function', () => ({
  kv: {
    get: async (key: string, options?: { scope: string }) =>
      kvStore.get(`${options?.scope ?? 'WORKSPACE'}:${key}`) ?? null,
  },
}));

const WORKSPACE_ID = 'workspace-1';

const buildConnection = ({
  id,
  scope = 'WORKSPACE',
  authFailedAt = null,
}: {
  id: string;
  scope?: string;
  authFailedAt?: string | null;
}) => ({ id, scope, authFailedAt });

const recordConnectionTenant = (connectionId: string, tenantId: string) =>
  kvStore.set(
    `WORKSPACE:${buildTeamsConnectedAccountTenantKvKey(connectionId)}`,
    tenantId,
  );

const recordTenantClaim = (tenantId: string, workspaceId: string) =>
  kvStore.set(`SERVER:${buildTeamsTenantKvKey(tenantId)}`, workspaceId);

describe('findTeamsTenantIdsHeldByWorkspace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    kvStore.clear();
  });

  it('should return each tenant of a working workspace connection that this workspace still holds', async () => {
    listTeamsConnectionsMock.mockResolvedValue([
      buildConnection({ id: 'held' }),
      buildConnection({ id: 'held-again' }),
      buildConnection({ id: 'lost' }),
      buildConnection({ id: 'personal', scope: 'USER' }),
      buildConnection({ id: 'failed', authFailedAt: '2026-11-01' }),
      buildConnection({ id: 'unclaimed' }),
    ]);
    recordConnectionTenant('held', 'tenant-held');
    recordConnectionTenant('held-again', 'tenant-held');
    recordConnectionTenant('lost', 'tenant-lost');
    recordConnectionTenant('personal', 'tenant-personal');
    recordConnectionTenant('failed', 'tenant-failed');
    recordTenantClaim('tenant-held', WORKSPACE_ID);
    recordTenantClaim('tenant-lost', 'workspace-2');
    recordTenantClaim('tenant-personal', WORKSPACE_ID);
    recordTenantClaim('tenant-failed', WORKSPACE_ID);

    await expect(
      findTeamsTenantIdsHeldByWorkspace({ workspaceId: WORKSPACE_ID }),
    ).resolves.toEqual(['tenant-held']);
  });
});
