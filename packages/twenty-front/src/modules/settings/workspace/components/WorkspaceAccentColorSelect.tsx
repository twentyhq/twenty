import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  DEFAULT_WORKSPACE_ACCENT_COLOR,
  WORKSPACE_ACCENT_COLORS,
  isWorkspaceAccentColor,
} from 'twenty-shared/workspace';
import { Dropdown } from 'twenty-ui/components/navigation';
import { VisuallyHidden } from 'twenty-ui/primitives/accessibility';
import { ColorSample } from 'twenty-ui/primitives/data-display';
import { type ThemeColor, themeCssVariables } from 'twenty-ui/theme';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useOptimisticWorkspaceUpdate } from '@/settings/workspace/hooks/useOptimisticWorkspaceUpdate';
import { SelectControl } from '@/ui/input/components/SelectControl';
import { ThemeColorPickerMenu } from '@/ui/input/components/ThemeColorPickerMenu';
import { useColorLabels } from '@/ui/input/hooks/useColorLabels';
import { useSelectTriggerFocus } from '@/ui/input/hooks/useSelectTriggerFocus';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledTrigger = styled.div`
  outline: none;
`;

const StyledColorSampleContainer = styled.span`
  align-items: center;
  display: flex;
  justify-content: center;
  width: calc(${themeCssVariables.icon.size.md} * 1px);
`;

export const WorkspaceAccentColorSelect = () => {
  const { t } = useLingui();
  const colorLabels = useColorLabels();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { updateWorkspaceOptimistically } = useOptimisticWorkspaceUpdate();
  const { isTriggerFocused, handleTriggerFocus, handleTriggerBlur } =
    useSelectTriggerFocus();

  const accentColor = isWorkspaceAccentColor(currentWorkspace?.accentColor)
    ? currentWorkspace.accentColor
    : DEFAULT_WORKSPACE_ACCENT_COLOR;

  const handleSelectColor = (color: ThemeColor) => {
    if (!isWorkspaceAccentColor(color) || color === accentColor) {
      return;
    }

    void updateWorkspaceOptimistically({ accentColor: color });
  };

  return (
    <DropdownRoot dropdownId="workspace-accent-color-select" type="picker">
      <Dropdown.Trigger
        render={<StyledTrigger />}
        nativeButton={false}
        onFocus={handleTriggerFocus}
        onBlur={handleTriggerBlur}
      >
        <VisuallyHidden>{t`Accent color`}</VisuallyHidden>
        <SelectControl
          selectSizeVariant="small"
          isFocused={isTriggerFocused}
          selectedOption={{
            value: accentColor,
            label: colorLabels[accentColor],
            LeftComponent: (
              <StyledColorSampleContainer>
                <ColorSample colorName={accentColor} />
              </StyledColorSampleContainer>
            ),
          }}
        />
      </Dropdown.Trigger>
      <DropdownContent align="end" aria-label={t`Accent color`}>
        <ThemeColorPickerMenu
          colorNames={WORKSPACE_ACCENT_COLORS}
          selectedColor={accentColor}
          onSelectColor={handleSelectColor}
        />
      </DropdownContent>
    </DropdownRoot>
  );
};
