import { pickApplicationsTakingStoreCardIdentity } from 'src/database/commands/oauth-application-cleanup/utils/pick-applications-taking-store-card-identity.util';

const buildApplication = ({
  id,
  workspaceId,
  day,
}: {
  id: string;
  workspaceId: string;
  day: number;
}) => ({
  id,
  name: id,
  workspaceId,
  createdAt: new Date(Date.UTC(2026, 10, day)),
});

describe('pickApplicationsTakingStoreCardIdentity', () => {
  it('picks the oldest application of each workspace that has none for the card', () => {
    const picked = pickApplicationsTakingStoreCardIdentity({
      perUrlApplications: [
        buildApplication({
          id: 'claude-code',
          workspaceId: 'workspace-a',
          day: 2,
        }),
        buildApplication({ id: 'claude', workspaceId: 'workspace-a', day: 1 }),
        buildApplication({
          id: 'claude-alone',
          workspaceId: 'workspace-b',
          day: 3,
        }),
        buildApplication({
          id: 'claude-beside-card',
          workspaceId: 'workspace-c',
          day: 1,
        }),
      ],
      workspaceIdsWithStoreCardApplication: new Set(['workspace-c']),
    });

    expect(picked.map(({ id }) => id)).toEqual(['claude', 'claude-alone']);
  });
});
