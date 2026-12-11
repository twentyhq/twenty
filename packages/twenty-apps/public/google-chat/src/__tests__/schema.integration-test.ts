import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { describe, expect, it } from 'vitest';

import { GOOGLE_CHAT_USER_LINK_OBJECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

describe('App installation', () => {
  it('deploys the Google Chat logic functions', async () => {
    const result = await new MetadataApiClient().query({
      findManyLogicFunctions: { name: true },
    });

    expect(
      result.findManyLogicFunctions.map((logicFunction) => logicFunction.name),
    ).toEqual(
      expect.arrayContaining([
        'google-chat-events-resolver',
        'google-chat-event-handler',
        'google-chat-late-answer',
        'google-chat-health-check',
        'google-chat-connection-status',
        'google-chat-create-connect-code',
        'google-chat-disconnect-domain',
        'google-chat-remove-user-link',
        'google-chat-uninstall',
      ]),
    );
  });

  it('creates the Google Chat user link object', async () => {
    const { objects } = await new MetadataApiClient().query({
      objects: {
        __args: { paging: { first: 200 }, filter: {} },
        edges: { node: { universalIdentifier: true, nameSingular: true } },
      },
    });

    expect(objects.edges.map((edge) => edge.node)).toContainEqual({
      universalIdentifier: GOOGLE_CHAT_USER_LINK_OBJECT_UNIVERSAL_IDENTIFIER,
      nameSingular: 'googleChatUserLink',
    });
  });
});
