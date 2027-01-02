import { SIDE_PANEL_FOCUS_ID } from '@/side-panel/constants/SidePanelFocusId';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';
import { Key } from 'ts-key-enum';

type WorkflowStepCmdEnterInSidePanelShortcutEffectProps = {
  onCmdEnter: () => void;
};

export const WorkflowStepCmdEnterInSidePanelShortcutEffect = ({
  onCmdEnter,
}: WorkflowStepCmdEnterInSidePanelShortcutEffectProps) => {
  useHotkeysOnFocusedElement({
    keys: [`${Key.Control}+${Key.Enter}`, `${Key.Meta}+${Key.Enter}`],
    callback: () => onCmdEnter(),
    focusId: SIDE_PANEL_FOCUS_ID,
    dependencies: [onCmdEnter],
  });

  return null;
};
