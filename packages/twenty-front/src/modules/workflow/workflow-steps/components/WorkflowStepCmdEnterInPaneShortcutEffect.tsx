import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { useGlobalHotkeys } from '@/ui/utilities/hotkey/hooks/useGlobalHotkeys';
import { useStore } from 'jotai';
import { Key } from 'ts-key-enum';

const LISTENER_OPTIONS_RUNNING_BEFORE_OPEN_IN_FULL_PAGE_SHORTCUT = {
  capture: true,
};

type WorkflowStepCmdEnterInPaneShortcutEffectProps = {
  onCmdEnter: () => void;
};

export const WorkflowStepCmdEnterInPaneShortcutEffect = ({
  onCmdEnter,
}: WorkflowStepCmdEnterInPaneShortcutEffectProps) => {
  const store = useStore();

  const handleCmdEnterUnlessSidePanelIsOpened = (
    keyboardEvent: KeyboardEvent,
  ) => {
    if (store.get(isSidePanelOpenedState.atom)) {
      return;
    }

    keyboardEvent.preventDefault();
    keyboardEvent.stopImmediatePropagation();

    onCmdEnter();
  };

  useGlobalHotkeys({
    keys: [`${Key.Control}+${Key.Enter}`, `${Key.Meta}+${Key.Enter}`],
    callback: handleCmdEnterUnlessSidePanelIsOpened,
    containsModifier: true,
    dependencies: [onCmdEnter, store],
    options: {
      eventListenerOptions:
        LISTENER_OPTIONS_RUNNING_BEFORE_OPEN_IN_FULL_PAGE_SHORTCUT,
      preventDefault: false,
    },
  });

  return null;
};
