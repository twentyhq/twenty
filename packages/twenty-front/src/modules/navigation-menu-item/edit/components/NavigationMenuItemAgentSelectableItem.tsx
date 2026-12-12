import { useState } from 'react';

import { NavigationMenuItemSelectableItem } from '@/navigation-menu-item/edit/components/NavigationMenuItemSelectableItem';
import { type NavigationMenuItemOption } from '@/navigation-menu-item/edit/types/NavigationMenuItemOption';
import { CoreAgentIcon } from '@/object-core/agents/components/CoreAgentIcon';

type NavigationMenuItemAgentSelectableItemProps = {
  item: NavigationMenuItemOption;
  agentAvatar: NonNullable<NavigationMenuItemOption['agentAvatar']>;
};

export const NavigationMenuItemAgentSelectableItem = ({
  item,
  agentAvatar,
}: NavigationMenuItemAgentSelectableItemProps) => {
  const [isHighlighted, setIsHighlighted] = useState(false);
  const isIdle = isHighlighted && item.isDisabled !== true;

  return (
    <NavigationMenuItemSelectableItem
      item={{
        ...item,
        icon: (
          <CoreAgentIcon
            activity={isIdle ? 'idle' : 'static'}
            agentId={agentAvatar.agentId}
            avatarColor={agentAvatar.avatarColor}
            avatarShape={agentAvatar.avatarShape}
            avatarFace={agentAvatar.avatarFace}
            size={16}
          />
        ),
      }}
      onPointerEnter={(event) =>
        setIsHighlighted(event.pointerType !== 'touch')
      }
      onPointerLeave={() => setIsHighlighted(false)}
      onFocus={() => setIsHighlighted(true)}
      onBlur={() => setIsHighlighted(false)}
    />
  );
};
