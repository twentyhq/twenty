import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { describe, expect, it } from 'vitest';

import {
  SHOW_VIEW_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  VIEW_CARD_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

describe('App installation', () => {
  it('registers show-view as a tool that displays the view card', async () => {
    const client = new MetadataApiClient();

    const { findManyLogicFunctions, frontComponents } = await client.query({
      findManyLogicFunctions: {
        universalIdentifier: true,
        toolTriggerSettings: true,
      },
      frontComponents: { universalIdentifier: true, isHeadless: true },
    });

    expect(
      findManyLogicFunctions.find(
        (logicFunction) =>
          logicFunction.universalIdentifier ===
          SHOW_VIEW_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      )?.toolTriggerSettings,
    ).toMatchObject({
      frontComponentUniversalIdentifier:
        VIEW_CARD_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
      inputSchema: { required: ['viewId'] },
    });

    expect(
      frontComponents.find(
        (frontComponent) =>
          frontComponent.universalIdentifier ===
          VIEW_CARD_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
      ),
    ).toEqual({
      universalIdentifier: VIEW_CARD_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
      isHeadless: false,
    });
  });
});
