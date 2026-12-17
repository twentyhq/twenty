import { type ReactNode } from 'react';
import { type IconComponent } from 'twenty-ui/icon';
import { type ListItemDescriptionPlacement } from 'twenty-ui/primitives/navigation';

import { type CoreAgentIconProps } from '@/object-core/agents/components/CoreAgentIcon';

export type NavigationMenuItemOption = {
  id: string;
  label: string;
  searchableValues?: string[];
  contextualText?: string;
  contextualTextPlacement?: ListItemDescriptionPlacement;
  Icon?: IconComponent;
  EndIcon?: IconComponent;
  icon?: ReactNode;
  agentAvatar?: Pick<
    CoreAgentIconProps,
    'agentId' | 'avatarColor' | 'avatarShape' | 'avatarFace'
  >;
  onClick: () => void;
  isDisabled?: boolean;
  isAlreadyInSidebar?: boolean;
  hasSubMenu?: boolean;
  accent?: 'default' | 'danger';
};
