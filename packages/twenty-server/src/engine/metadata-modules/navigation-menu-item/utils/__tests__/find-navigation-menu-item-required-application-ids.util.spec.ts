import { NavigationMenuItemType } from 'twenty-shared/types';

import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { type FlatAgentMaps } from 'src/engine/metadata-modules/flat-agent/types/flat-agent-maps.type';
import { findNavigationMenuItemRequiredApplicationIds } from 'src/engine/metadata-modules/navigation-menu-item/utils/find-navigation-menu-item-required-application-ids.util';

const AGENT_ID = 'agent-id';
const AGENT_APPLICATION_ID = 'agent-application-id';

const flatAgentMaps: FlatAgentMaps = {
  byUniversalIdentifier: {
    agent: { id: AGENT_ID, applicationId: AGENT_APPLICATION_ID } as FlatAgent,
  },
  universalIdentifierById: { [AGENT_ID]: 'agent' },
  universalIdentifiersByApplicationId: {},
};

describe('findNavigationMenuItemRequiredApplicationIds', () => {
  it('requires the application of the agent it runs', () => {
    expect(
      findNavigationMenuItemRequiredApplicationIds({
        navigationMenuItem: {
          type: NavigationMenuItemType.AGENT,
          agentId: AGENT_ID,
        },
        flatAgentMaps,
      }),
    ).toEqual([AGENT_APPLICATION_ID]);
  });

  it.each([
    NavigationMenuItemType.OBJECT,
    NavigationMenuItemType.VIEW,
    NavigationMenuItemType.RECORD,
    NavigationMenuItemType.LINK,
    NavigationMenuItemType.WORKFLOW,
  ])('requires no application to open a %s item', (type) => {
    expect(
      findNavigationMenuItemRequiredApplicationIds({
        navigationMenuItem: { type },
        flatAgentMaps,
      }),
    ).toEqual([]);
  });
});
