import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { type ThemeColor } from 'twenty-ui/theme';

import { ThemeColorPickerMenu } from '@/ui/input/components/ThemeColorPickerMenu';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';

const StyledPopupScope = styled.div`
  display: contents;
`;

type AvatarFieldInputColorPickerProps = {
  dropdownId: string;
  label: string;
  emptyColorLabel: string;
  emptyColorIcon: ReactNode;
  triggerIcon: ReactNode;
  selectedColor: ThemeColor | null;
  onColorChange: (color: ThemeColor | null) => void;
};

export const AvatarFieldInputColorPicker = ({
  dropdownId,
  label,
  emptyColorLabel,
  emptyColorIcon,
  triggerIcon,
  selectedColor,
  onColorChange,
}: AvatarFieldInputColorPickerProps) => (
  <DropdownRoot dropdownId={dropdownId} type="picker">
    <Dropdown.Trigger
      render={
        <LightIconButton aria-label={label} tooltip={label}>
          {triggerIcon}
        </LightIconButton>
      }
    />
    <DropdownContent
      side="right"
      align="start"
      sideOffset={-24}
      alignOffset={24}
      aria-label={label}
    >
      <StyledPopupScope data-click-outside-id={dropdownId}>
        <ThemeColorPickerMenu
          selectedColor={selectedColor ?? undefined}
          onSelectColor={onColorChange}
          pinnedOptionLabel={emptyColorLabel}
          pinnedOptionStartIcon={emptyColorIcon}
          isPinnedOptionSelected={!isDefined(selectedColor)}
          onSelectPinnedOption={() => onColorChange(null)}
        />
      </StyledPopupScope>
    </DropdownContent>
  </DropdownRoot>
);
