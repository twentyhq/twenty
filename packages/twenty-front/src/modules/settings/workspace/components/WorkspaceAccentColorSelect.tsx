import { useLingui } from '@lingui/react/macro';
import {
  DEFAULT_WORKSPACE_ACCENT_COLOR,
  WORKSPACE_ACCENT_COLORS,
  isWorkspaceAccentColor,
} from 'twenty-shared/workspace';
import { Dropdown } from 'twenty-ui/components/navigation';
import { ColorSample } from 'twenty-ui/primitives/data-display';
import { type ThemeColor } from 'twenty-ui/theme';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useOptimisticWorkspaceUpdate } from '@/settings/workspace/hooks/useOptimisticWorkspaceUpdate';
import { SelectControl } from '@/ui/input/components/SelectControl';
import { ThemeColorPickerMenu } from '@/ui/input/components/ThemeColorPickerMenu';
import { useColorLabels } from '@/ui/input/hooks/useColorLabels';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const WorkspaceAccentColorSelect = () => {
  const { t } = useLingui();
  const colorLabels = useColorLabels();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { updateWorkspaceOptimistically } = useOptimisticWorkspaceUpdate();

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
        render={<div />}
        nativeButton={false}
        aria-label={t`Accent color`}
      >
        <SelectControl
          selectSizeVariant="small"
          selectedOption={{
            value: accentColor,
            label: colorLabels[accentColor],
            LeftComponent: <ColorSample colorName={accentColor} />,
          }}
        />
      </Dropdown.Trigger>
      <DropdownContent align="end">
        <ThemeColorPickerMenu
          colorNames={WORKSPACE_ACCENT_COLORS}
          selectedColor={accentColor}
          onSelectColor={handleSelectColor}
        />
      </DropdownContent>
    </DropdownRoot>
  );
};
