import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';

const ASSIGN_INPUT = {
  threadId: '6f1d7c2a-3b4e-4f5a-8b9c-0d1e2f3a4b5c',
  assigneeWorkspaceMemberId: '20202020-0000-4000-8000-000000000003',
};

const importAssignInboxThread = async () => {
  const module = await import('@/sdk/inbox/assign-inbox-thread');

  return module.assignInboxThread;
};

const graphqlResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

describe('assignInboxThread', () => {
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('TWENTY_API_URL', 'https://api.test');
    vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', undefined);
    vi.stubEnv('TWENTY_APP_APPLICATION_ACCESS_TOKEN', 'app-token');
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    fetchSpy.mockRestore();
  });

  it('calls the assignInboxThread mutation on the metadata API', async () => {
    fetchSpy.mockResolvedValue(
      graphqlResponse({ data: { assignInboxThread: true } }),
    );

    const assignInboxThread = await importAssignInboxThread();

    await expect(assignInboxThread(ASSIGN_INPUT)).resolves.toBe(undefined);

    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [url, requestInit] = fetchSpy.mock.calls[0];

    expect(url).toBe('https://api.test/metadata');

    const sentBody = JSON.parse(String(requestInit?.body));

    expect(sentBody.query).toContain('assignInboxThread(input:$v1)');
    expect(Object.values(sentBody.variables)).toEqual([ASSIGN_INPUT]);
  });

  it('sends a null assignee to unassign the conversation', async () => {
    fetchSpy.mockResolvedValue(
      graphqlResponse({ data: { assignInboxThread: true } }),
    );

    const assignInboxThread = await importAssignInboxThread();
    const unassignInput = { ...ASSIGN_INPUT, assigneeWorkspaceMemberId: null };

    await assignInboxThread(unassignInput);

    const [, requestInit] = fetchSpy.mock.calls[0];
    const sentBody = JSON.parse(String(requestInit?.body));

    expect(Object.values(sentBody.variables)).toEqual([unassignInput]);
  });

  it('surfaces GraphQL errors as a rejection', async () => {
    fetchSpy.mockResolvedValue(
      graphqlResponse({ errors: [{ message: 'Chat thread not found' }] }),
    );

    const assignInboxThread = await importAssignInboxThread();

    await expect(assignInboxThread(ASSIGN_INPUT)).rejects.toThrow(
      /Chat thread not found/,
    );
  });
});
