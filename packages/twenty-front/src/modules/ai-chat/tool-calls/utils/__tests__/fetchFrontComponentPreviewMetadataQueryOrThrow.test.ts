import { fetchFrontComponentPreviewMetadataQueryOrThrow } from '@/ai-chat/tool-calls/utils/fetchFrontComponentPreviewMetadataQueryOrThrow';

it.each([
  'mutation Change { __typename }',
  'subscription Listen { __typename }',
  'query One { __typename } query Two { __typename }',
])(
  'rejects an unsupported document before requesting an application token',
  async (query) => {
    const getApplicationAccessToken = jest.fn();

    await expect(
      fetchFrontComponentPreviewMetadataQueryOrThrow({
        body: JSON.stringify({ query }),
        getApplicationAccessToken,
      }),
    ).rejects.toMatchObject({
      code: 'AI_FRONT_COMPONENT_PREVIEW_METADATA_QUERY_REQUIRED',
      message: 'Only Metadata API queries are available in previews.',
    });
    expect(getApplicationAccessToken).not.toHaveBeenCalled();
  },
);
