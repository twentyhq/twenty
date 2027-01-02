import { type ComponentProps, type MouseEvent, type ReactNode } from 'react';
import { type Dropdown } from 'twenty-ui/components/navigation';
import { type IconComponent } from 'twenty-ui/icon';

export type MenuItemWithOptionDropdownProps = {
  dropdownContent: ReactNode;
  dropdownId: string;
  isIconDisplayedOnHoverOnly?: boolean;
  LeftComponent?: ReactNode;
  RightIcon?: IconComponent | null;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  onMouseEnter?: (event: MouseEvent<HTMLDivElement>) => void;
  onMouseLeave?: (event: MouseEvent<HTMLDivElement>) => void;
  text: ReactNode;
  dropdownAlign?: ComponentProps<typeof Dropdown.Content>['align'];
  selected?: boolean;
};
