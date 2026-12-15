import {
  CLIENT_CAPABILITIES_META_KEY,
  PROTOCOL_VERSION_META_KEY,
} from '@modelcontextprotocol/server';

import { MCP_MODERN_PROTOCOL_VERSION } from 'src/engine/api/mcp/constants/mcp-modern-protocol-version.constant';
import { callFrontComponentPreview } from 'src/engine/api/mcp/utils/call-front-component-preview.util';

const draftId = '20202020-0000-4000-8000-000000000001';
const reviewUrl = `https://workspace.example.com/component-review/${draftId}`;
const envelope = {
  [PROTOCOL_VERSION_META_KEY]: MCP_MODERN_PROTOCOL_VERSION,
  [CLIENT_CAPABILITIES_META_KEY]: { elicitation: { url: {} } },
};
const preview = {
  content: [{ type: 'text', text: reviewUrl }],
  structuredContent: { success: true, result: { draftId, reviewUrl } },
};

describe('callFrontComponentPreview', () => {
  const execute = jest.fn().mockResolvedValue(preview);
  const readDraft = jest.fn();

  it('requests a URL prompt for a client that advertises support', async () => {
    await expect(
      callFrontComponentPreview({ request: { envelope }, execute, readDraft }),
    ).resolves.toMatchObject({
      resultType: 'input_required',
      inputRequests: {
        [draftId]: {
          method: 'elicitation/create',
          params: { mode: 'url', url: reviewUrl },
        },
      },
    });
    expect(execute).toHaveBeenCalledWith(true);
  });

  it.each([
    undefined,
    {
      ...envelope,
      [CLIENT_CAPABILITIES_META_KEY]: { elicitation: { form: {} } },
    },
  ])(
    'keeps the normal link response without URL support %#',
    async (clientEnvelope) => {
      await expect(
        callFrontComponentPreview({
          request: { envelope: clientEnvelope },
          execute,
          readDraft,
        }),
      ).resolves.toBe(preview);
    },
  );

  it('passes through compilation errors', async () => {
    const failure = { content: [], isError: true };
    execute.mockResolvedValueOnce(failure);
    await expect(
      callFrontComponentPreview({ request: { envelope }, execute, readDraft }),
    ).resolves.toBe(failure);
  });

  it.each(['accept', 'cancel', 'decline'])(
    'checks the stored draft on %s without creating another revision',
    async (action) => {
      const status = {
        draftId,
        checksum: 'revision',
        name: 'Summary',
        isCurrent: true,
      };
      readDraft.mockResolvedValueOnce({
        success: true,
        result: { ...status, source: 'source' },
      });
      const result = await callFrontComponentPreview({
        request: {
          envelope,
          inputResponses: {
            [draftId]: { action, publishedComponentId: draftId },
          },
        },
        execute,
        readDraft,
      });
      expect(execute).not.toHaveBeenCalled();
      expect(readDraft).toHaveBeenCalledWith(draftId);
      expect(result).toHaveProperty('structuredContent', {
        success: true,
        message: expect.any(String),
        result: status,
      });
    },
  );

  it('reports publication only when Twenty saved the draft', async () => {
    readDraft.mockResolvedValueOnce({
      success: true,
      result: {
        draftId,
        checksum: 'revision',
        name: 'Summary',
        isCurrent: true,
        publishedComponentId: draftId,
      },
    });
    const result = await callFrontComponentPreview({
      request: {
        envelope,
        inputResponses: { [draftId]: { action: 'accept' } },
      },
      execute,
      readDraft,
    });
    expect(result).toHaveProperty(
      'structuredContent.result.publishedComponentId',
      draftId,
    );
  });

  it('does not recompile when the caller can no longer read the draft', async () => {
    readDraft.mockResolvedValueOnce({ success: false });
    await expect(
      callFrontComponentPreview({
        request: {
          envelope,
          inputResponses: { [draftId]: { action: 'accept' } },
        },
        execute,
        readDraft,
      }),
    ).resolves.toMatchObject({ isError: true });
    expect(execute).not.toHaveBeenCalled();
  });
});
