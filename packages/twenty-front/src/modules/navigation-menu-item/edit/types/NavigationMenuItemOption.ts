import { type ReactNode } from 'react';
import { type IconComponent } from 'twenty-ui/icon';
import { type ListItemDescriptionPlacement } from 'twenty-ui/primitives/navigation';

export type NavigationMenuItemOption = {
  id: string;
  label: string;
  searchableValues?: string[];
  contextualText?: string;
  contextualTextPlacement?: ListItemDescriptionPlacement;
  Icon?: IconComponent;
  icon?: ReactNode | ((isPreviewed: boolean) => ReactNode);
  onClick: () => void;
  isDisabled?: boolean;
  isAlreadyInSidebar?: boolean;
  hasSubMenu?: boolean;
  accent?: 'default' | 'danger';
};
