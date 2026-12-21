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

  it('calls the assignAgentChatThread mutation on the metadata API', async () => {
    fetchSpy.mockResolvedValue(
      graphqlResponse({ data: { assignAgentChatThread: true } }),
    );

    const assignInboxThread = await importAssignInboxThread();

    await expect(assignInboxThread(ASSIGN_INPUT)).resolves.toBe(undefined);

    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [url, requestInit] = fetchSpy.mock.calls[0];

    expect(url).toBe('https://api.test/metadata');

    const sentBody = JSON.parse(String(requestInit?.body));

    expect(sentBody.query).toContain(
      'assignAgentChatThread(threadId:$v1,assigneeWorkspaceMemberId:$v2)',
    );
    expect(sentBody.variables).toEqual({
      v1: ASSIGN_INPUT.threadId,
      v2: ASSIGN_INPUT.assigneeWorkspaceMemberId,
    });
  });

  it('sends a null assignee to unassign the conversation', async () => {
    fetchSpy.mockResolvedValue(
      graphqlResponse({ data: { assignAgentChatThread: true } }),
    );

    const assignInboxThread = await importAssignInboxThread();

    await assignInboxThread({
      ...ASSIGN_INPUT,
      assigneeWorkspaceMemberId: null,
    });

    const [, requestInit] = fetchSpy.mock.calls[0];
    const sentBody = JSON.parse(String(requestInit?.body));

    expect(sentBody.variables).toEqual({
      v1: ASSIGN_INPUT.threadId,
      v2: null,
    });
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
