import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ enrichLinkedinPeople: vi.fn() }));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS: {
    person: { universalIdentifier: 'person-object-id' },
  },
}));

vi.mock('src/logic-functions/utils/enrich-linkedin-people.util', () => ({
  enrichLinkedinPeople: mocks.enrichLinkedinPeople,
}));

const { linkedinEnrichPeopleHandler } =
  await import('src/logic-functions/linkedin-enrich-people');
const { linkedinEnrichPeopleToolHandler } =
  await import('src/logic-functions/linkedin-enrich-people-tool');

describe('LinkedIn enrich people workflow step and AI tool', () => {
  beforeEach(() => {
    mocks.enrichLinkedinPeople
      .mockReset()
      .mockResolvedValue({ enrichedCount: 0, results: [] });
  });

  it('takes the records a workflow step passes, with any workspace account', async () => {
    await linkedinEnrichPeopleHandler({
      people: [{ id: 'priya-id' }, { id: 'omar-id' }],
    });

    expect(mocks.enrichLinkedinPeople).toHaveBeenCalledWith(
      expect.objectContaining({
        personIds: ['priya-id', 'omar-id'],
        userWorkspaceId: null,
      }),
    );
  });

  it('accepts a single record in a workflow step', async () => {
    await linkedinEnrichPeopleHandler({ people: { id: 'priya-id' } });

    expect(mocks.enrichLinkedinPeople).toHaveBeenCalledWith(
      expect.objectContaining({ personIds: ['priya-id'] }),
    );
  });

  it('takes the ids an AI tool call passes, for the chatting member', async () => {
    await linkedinEnrichPeopleToolHandler(
      { people: ['priya-id'] },
      { userWorkspaceId: 'ada-user-workspace-id' },
    );

    expect(mocks.enrichLinkedinPeople).toHaveBeenCalledWith(
      expect.objectContaining({
        personIds: ['priya-id'],
        userWorkspaceId: 'ada-user-workspace-id',
      }),
    );
  });
});
