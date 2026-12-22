import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';

import { uploadAgentAttachment } from '@/sdk/logic-function/agents/upload-agent-attachment';

const UPLOAD_URL = 'https://storage.test/upload/pending-file';

const toGraphqlResponse = (data: Record<string, unknown>) =>
  new Response(JSON.stringify({ data }), { status: 200 });

const toUploadTargetResponse = () =>
  toGraphqlResponse({
    createFileUpload: {
      fileId: 'pending-file',
      uploadUrl: UPLOAD_URL,
      contentType: 'application/pdf',
    },
  });

const readGraphqlRequest = async (body: BodyInit | null | undefined) =>
  JSON.parse(await new Response(body).text());

describe('uploadAgentAttachment', () => {
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    vi.stubEnv('TWENTY_API_URL', 'https://api.test');
    vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', 'app-token');
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    fetchSpy.mockRestore();
  });

  it('uploads into the agent chat folder and returns what runAgent expects', async () => {
    fetchSpy
      .mockResolvedValueOnce(toUploadTargetResponse())
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        toGraphqlResponse({ completeFileUpload: { id: 'stored-file' } }),
      );

    const content = new Uint8Array([1, 2, 3]);
    const signal = new AbortController().signal;

    const attachment = await uploadAgentAttachment({
      filename: 'quote.pdf',
      content,
      signal,
    });

    expect(attachment).toEqual({
      fileId: 'stored-file',
      filename: 'quote.pdf',
    });

    const [createUrl, createInit] = fetchSpy.mock.calls[0];
    const createRequest = await readGraphqlRequest(createInit?.body);

    expect(createUrl).toBe('https://api.test/metadata');
    expect(new Headers(createInit?.headers).get('Authorization')).toBe(
      'Bearer app-token',
    );
    expect(createRequest.query).toContain('fileFolder: AgentChat');
    expect(createRequest.variables).toEqual({ filename: 'quote.pdf', size: 3 });

    const [uploadUrl, uploadInit] = fetchSpy.mock.calls[1];

    expect(uploadUrl).toBe(UPLOAD_URL);
    expect(uploadInit?.method).toBe('PUT');
    expect(new Headers(uploadInit?.headers).get('Content-Type')).toBe(
      'application/pdf',
    );
    expect(new Headers(uploadInit?.headers).has('Authorization')).toBe(false);
    expect(uploadInit?.body).toBe(content);

    const [, completeInit] = fetchSpy.mock.calls[2];

    expect((await readGraphqlRequest(completeInit?.body)).variables).toEqual({
      fileId: 'pending-file',
    });

    for (const [, init] of fetchSpy.mock.calls) {
      expect(init?.signal).toBe(signal);
    }
  });

  it('does not complete an upload the storage refused', async () => {
    fetchSpy
      .mockResolvedValueOnce(toUploadTargetResponse())
      .mockResolvedValueOnce(
        new Response('denied', { status: 403, statusText: 'Forbidden' }),
      );

    await expect(
      uploadAgentAttachment({
        filename: 'quote.pdf',
        content: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow(
      'uploadAgentAttachment() failed: upload answered HTTP 403 Forbidden',
    );

    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('fails with the server error when the upload cannot be declared', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ errors: [{ message: 'Missing UPLOAD_FILE flag' }] }),
        { status: 200 },
      ),
    );

    await expect(
      uploadAgentAttachment({
        filename: 'quote.pdf',
        content: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow(
      'uploadAgentAttachment() failed: Missing UPLOAD_FILE flag',
    );

    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
