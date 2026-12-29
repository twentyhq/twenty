import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { type ReactElement } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { getIconTileColorShades } from 'twenty-ui/components/data-display';
import { IconButton, LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconApps, type IconComponent } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { ColorSample } from 'twenty-ui/primitives/data-display';
import {
  type ButtonSize,
  type ButtonVariant,
} from 'twenty-ui/primitives/input';
import { type ThemeColor } from 'twenty-ui/theme';

import { IconPickerMenu } from '@/ui/input/components/IconPickerMenu';
import { ThemeColorPickerMenu } from '@/ui/input/components/ThemeColorPickerMenu';
import { ICON_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/ui/input/components/constants/IconPickerDropdownContentWidth';
import { ICON_PICKER_DEFAULT_VISIBLE_COUNT } from '@/ui/input/components/constants/IconPickerDefaultVisibleCount';
import { iconPickerVisibleCountState } from '@/ui/input/states/iconPickerVisibleCountState';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useLingui } from '@lingui/react/macro';

type IconPickerProps = {
  disabled?: boolean;
  dropdownId?: string;
  onChange: (params: { iconKey: string; Icon: IconComponent }) => void;
  selectedIconKey?: string;
  onClose?: () => void;
  onOpen?: () => void;
  variant?: ButtonVariant;
  className?: string;
  size?: ButtonSize;
  clickableComponent?: ReactElement;
  dropdownWidth?: number;
  dropdownSideOffset?: number;
  maxIconsVisible?: number;
  iconColor?: ThemeColor;
  iconColorPicker?: {
    selectedColor: ThemeColor;
    onColorChange: (color: ThemeColor) => void;
  };
};

const StyledColorPopupContent = styled.div`
  display: contents;
`;

export const IconPicker = ({
  disabled,
  dropdownId = 'icon-picker',
  onChange,
  selectedIconKey,
  onClose,
  onOpen,
  variant = 'outline',
  className,
  size = 'md',
  clickableComponent,
  dropdownWidth = ICON_PICKER_DROPDOWN_CONTENT_WIDTH,
  dropdownSideOffset,
  maxIconsVisible = ICON_PICKER_DEFAULT_VISIBLE_COUNT,
  iconColorPicker,
  iconColor,
}: IconPickerProps) => {
  const { t } = useLingui();
  const setIconPickerVisibleCount = useSetAtomFamilyState(
    iconPickerVisibleCountState,
    dropdownId,
  );
  const { getIcon } = useIcons();
  const DisplayIcon = isNonEmptyString(selectedIconKey)
    ? getIcon(selectedIconKey)
    : IconApps;
  const selectedColor = iconColorPicker?.selectedColor ?? iconColor;
  const displayColor = isDefined(selectedColor)
    ? getIconTileColorShades(selectedColor).iconColor
    : undefined;
  const iconAriaLabel = isNonEmptyString(selectedIconKey)
    ? t`(selected: ${selectedIconKey})`
    : t`(no icon selected)`;
  const colorDropdownId = `${dropdownId}-icon-color-picker`;

  return (
    <div className={className}>
      <DropdownRoot
        dropdownId={dropdownId}
        type="picker"
        onOpenChange={(open) => {
          if (!open) {
            onClose?.();
            return;
          }

          setIconPickerVisibleCount(maxIconsVisible);
          onOpen?.();
        }}
      >
        <Dropdown.Trigger
          disabled={disabled}
          nativeButton={!isDefined(clickableComponent)}
          render={
            clickableComponent ?? (
              <IconButton
                aria-label={t`Click to select icon ${iconAriaLabel}`}
                variant={variant}
                size={size}
              >
                <DisplayIcon color={displayColor} />
              </IconButton>
            )
          }
        />
        <DropdownContent
          aria-label={t`Choose icon`}
          align="end"
          width={dropdownWidth}
          sideOffset={dropdownSideOffset}
        >
          <IconPickerMenu
            dropdownId={dropdownId}
            onChange={onChange}
            selectedIconKey={selectedIconKey}
            dropdownWidth={dropdownWidth}
            iconColor={selectedColor}
            searchRowActions={
              isDefined(iconColorPicker) && (
                <DropdownRoot dropdownId={colorDropdownId} type="picker">
                  <Dropdown.Trigger
                    render={
                      <LightIconButton aria-label={t`Choose icon color`}>
                        <ColorSample
                          colorName={iconColorPicker.selectedColor}
                          size="md"
                        />
                      </LightIconButton>
                    }
                  />
                  <DropdownContent
                    side="right"
                    align="start"
                    sideOffset={-24}
                    alignOffset={24}
                    width={dropdownWidth}
                  >
                    <StyledColorPopupContent
                      data-click-outside-id={colorDropdownId}
                    >
                      <ThemeColorPickerMenu
                        selectedColor={iconColorPicker.selectedColor}
                        onSelectColor={iconColorPicker.onColorChange}
                      />
                    </StyledColorPopupContent>
                  </DropdownContent>
                </DropdownRoot>
              )
            }
          />
        </DropdownContent>
      </DropdownRoot>
    </div>
  );
};
