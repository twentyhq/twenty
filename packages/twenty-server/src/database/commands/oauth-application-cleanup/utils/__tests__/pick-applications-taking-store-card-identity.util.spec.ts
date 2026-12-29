import { pickApplicationsTakingStoreCardIdentity } from 'src/database/commands/oauth-application-cleanup/utils/pick-applications-taking-store-card-identity.util';

const buildApplication = (id: string, workspaceId: string, day: number) => ({
  id,
  name: id,
  workspaceId,
  createdAt: new Date(Date.UTC(2026, 10, day)),
});

describe('pickApplicationsTakingStoreCardIdentity', () => {
  it('picks the oldest application of each workspace that has none for the card', () => {
    const picked = pickApplicationsTakingStoreCardIdentity({
      perUrlApplications: [
        buildApplication('claude-code', 'workspace-a', 2),
        buildApplication('claude', 'workspace-a', 1),
        buildApplication('claude-alone', 'workspace-b', 3),
        buildApplication('claude-beside-card', 'workspace-c', 1),
      ],
      workspaceIdsWithStoreCardApplication: new Set(['workspace-c']),
    });

    expect(picked.map(({ id }) => id)).toEqual(['claude', 'claude-alone']);
  });
});
