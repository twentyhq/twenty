import { CommandMenuItemDropdownTrigger } from '@/command-menu/components/CommandMenuItemDropdownTrigger';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { type ComponentProps, type ReactNode } from 'react';

type SidePanelDropdownItemProps = Pick<
  ComponentProps<typeof CommandMenuItemDropdownTrigger>,
  'Icon' | 'label' | 'description'
> & {
  id: string;
  type?: ComponentProps<typeof DropdownRoot>['type'];
  children: ReactNode;
};

export const SidePanelDropdownItem = ({
  id,
  type = 'picker',
  Icon,
  label,
  description,
  children,
}: SidePanelDropdownItemProps) => {
  const { openDropdown } = useOpenDropdown();

  return (
    <SelectableListItem
      itemId={id}
      onEnter={() => openDropdown({ dropdownComponentInstanceIdFromProps: id })}
    >
      <DropdownRoot dropdownId={id} type={type}>
        <CommandMenuItemDropdownTrigger
          id={id}
          Icon={Icon}
          label={label}
          description={description}
          contextualTextPosition="right"
        />
        <DropdownContent
          side="bottom"
          align="end"
          collisionPadding={{ left: 0, right: 0 }}
        >
          {children}
        </DropdownContent>
      </DropdownRoot>
    </SelectableListItem>
  );
};
