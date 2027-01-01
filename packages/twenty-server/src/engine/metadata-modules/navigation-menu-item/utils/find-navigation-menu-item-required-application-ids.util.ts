import { NavigationMenuItemType } from 'twenty-shared/types';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { type FlatAgentMaps } from 'src/engine/metadata-modules/flat-agent/types/flat-agent-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type NavigationMenuItemDTO } from 'src/engine/metadata-modules/navigation-menu-item/dtos/navigation-menu-item.dto';

// the applications whose code the item runs, whoever owns the item; object permissions govern what it opens
export const findNavigationMenuItemRequiredApplicationIds = ({
  navigationMenuItem: { type, agentId },
  flatAgentMaps,
}: {
  navigationMenuItem: Pick<NavigationMenuItemDTO, 'type' | 'agentId'>;
  flatAgentMaps: FlatAgentMaps;
}): string[] => {
  switch (type) {
    case NavigationMenuItemType.AGENT: {
      const agent = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: agentId ?? undefined,
        flatEntityMaps: flatAgentMaps,
      });

      return isDefined(agent) ? [agent.applicationId] : [];
    }
    case NavigationMenuItemType.VIEW:
    case NavigationMenuItemType.FOLDER:
    case NavigationMenuItemType.LINK:
    case NavigationMenuItemType.OBJECT:
    case NavigationMenuItemType.RECORD:
    case NavigationMenuItemType.PAGE_LAYOUT:
    case NavigationMenuItemType.AGENT_CHAT_CHANNEL:
    case NavigationMenuItemType.NATIVE_PAGE:
    case NavigationMenuItemType.WORKFLOW:
    case NavigationMenuItemType.TAB:
    case NavigationMenuItemType.SECTION:
      return [];
    default:
      return assertUnreachable(type);
  }
};
