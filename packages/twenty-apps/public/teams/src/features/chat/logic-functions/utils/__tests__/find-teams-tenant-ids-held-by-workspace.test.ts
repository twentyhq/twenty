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
  kv: { get: async (key: string) => kvStore.get(key) ?? null },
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
    kvStore.set(buildTeamsConnectedAccountTenantKvKey('held'), 'tenant-held');
    kvStore.set(
      buildTeamsConnectedAccountTenantKvKey('held-again'),
      'tenant-held',
    );
    kvStore.set(buildTeamsConnectedAccountTenantKvKey('lost'), 'tenant-lost');
    kvStore.set(
      buildTeamsConnectedAccountTenantKvKey('personal'),
      'tenant-personal',
    );
    kvStore.set(
      buildTeamsConnectedAccountTenantKvKey('failed'),
      'tenant-failed',
    );
    kvStore.set(buildTeamsTenantKvKey('tenant-held'), WORKSPACE_ID);
    kvStore.set(buildTeamsTenantKvKey('tenant-lost'), 'workspace-2');
    kvStore.set(buildTeamsTenantKvKey('tenant-personal'), WORKSPACE_ID);
    kvStore.set(buildTeamsTenantKvKey('tenant-failed'), WORKSPACE_ID);

    await expect(
      findTeamsTenantIdsHeldByWorkspace({ workspaceId: WORKSPACE_ID }),
    ).resolves.toEqual(['tenant-held']);
  });

  it('should return nothing without a Teams connection', async () => {
    listTeamsConnectionsMock.mockResolvedValue([]);

    await expect(
      findTeamsTenantIdsHeldByWorkspace({ workspaceId: WORKSPACE_ID }),
    ).resolves.toEqual([]);
  });
});
