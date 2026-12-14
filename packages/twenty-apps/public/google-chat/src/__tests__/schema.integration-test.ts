import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { describe, expect, it } from 'vitest';

import {
  GOOGLE_CHAT_ASSISTANT_REQUEST_OBJECT_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_USER_LINK_OBJECT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

describe('App installation', () => {
  it('creates the Google Chat objects', async () => {
    const { objects } = await new MetadataApiClient().query({
      objects: {
        __args: { paging: { first: 200 }, filter: {} },
        edges: { node: { universalIdentifier: true, nameSingular: true } },
      },
    });

    const installedObjects = objects.edges.map((edge) => edge.node);

    expect(installedObjects).toContainEqual({
      universalIdentifier: GOOGLE_CHAT_USER_LINK_OBJECT_UNIVERSAL_IDENTIFIER,
      nameSingular: 'googleChatUserLink',
    });
    expect(installedObjects).toContainEqual({
      universalIdentifier:
        GOOGLE_CHAT_ASSISTANT_REQUEST_OBJECT_UNIVERSAL_IDENTIFIER,
      nameSingular: 'googleChatAssistantRequest',
    });
  });
});
