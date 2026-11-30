import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ enrichLinkedinPeopleOrThrow: vi.fn() }));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock(
  'src/logic-functions/utils/enrich-linkedin-people-or-throw.util',
  () => ({
    enrichLinkedinPeopleOrThrow: mocks.enrichLinkedinPeopleOrThrow,
  }),
);

const { linkedinEnrichPeopleRouteHandler } =
  await import('src/logic-functions/linkedin-enrich-people-route');
const { LinkedinEnrichmentUnavailableError } =
  await import('src/logic-functions/utils/linkedin-enrichment-unavailable-error.util');

const UNAVAILABLE = {
  isEnrichmentAvailable: false,
  enrichedCount: 0,
  results: [],
};

describe('linkedinEnrichPeopleRouteHandler', () => {
  beforeEach(() => {
    mocks.enrichLinkedinPeopleOrThrow
      .mockReset()
      .mockResolvedValue({ enrichedCount: 0, results: [] });
  });

  it('enriches the selected people with the member accounts', async () => {
    await expect(
      linkedinEnrichPeopleRouteHandler(
        { body: { personIds: ['priya-id'] } },
        { userWorkspaceId: 'ada-user-workspace-id' },
      ),
    ).resolves.toEqual({
      isEnrichmentAvailable: true,
      enrichedCount: 0,
      results: [],
    });
    expect(mocks.enrichLinkedinPeopleOrThrow).toHaveBeenCalledWith(
      expect.objectContaining({
        personIds: ['priya-id'],
        accountScope: {
          kind: 'MEMBER',
          userWorkspaceId: 'ada-user-workspace-id',
        },
      }),
    );
  });

  it('never falls back to workspace accounts without a member', async () => {
    await expect(
      linkedinEnrichPeopleRouteHandler(
        { body: { personIds: ['priya-id'] } },
        { userWorkspaceId: null },
      ),
    ).resolves.toEqual(UNAVAILABLE);
    expect(mocks.enrichLinkedinPeopleOrThrow).not.toHaveBeenCalled();
  });

  it('reports when the member has no account with enrichment on', async () => {
    mocks.enrichLinkedinPeopleOrThrow.mockRejectedValue(
      new LinkedinEnrichmentUnavailableError(),
    );

    await expect(
      linkedinEnrichPeopleRouteHandler(
        { body: { personIds: ['priya-id'] } },
        { userWorkspaceId: 'ada-user-workspace-id' },
      ),
    ).resolves.toEqual(UNAVAILABLE);
  });
});
