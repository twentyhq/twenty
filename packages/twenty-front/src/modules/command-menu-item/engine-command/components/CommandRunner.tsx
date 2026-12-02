import { isDefined } from 'twenty-shared/utils';

import { SplitViewCommandScope } from '@/command-menu-item/engine-command/components/SplitViewCommandScope';
import { CommandMenuItemErrorBoundary } from '@/command-menu-item/display/components/CommandMenuItemErrorBoundary';
import { ENGINE_COMPONENT_KEY_COMPONENT_MAP } from '@/command-menu-item/engine-command/constants/EngineComponentKeyHeadlessComponentMap';
import { useUnmountCommand } from '@/command-menu-item/engine-command/hooks/useUnmountEngineCommand';
import { CommandComponentInstanceContext } from '@/command-menu-item/engine-command/states/contexts/CommandComponentInstanceContext';
import { headlessCommandContextApisState } from '@/command-menu-item/engine-command/states/headlessCommandContextApisState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const CommandRunner = () => {
  const headlessCommandContextApis = useAtomStateValue(
    headlessCommandContextApisState,
  );
  const unmountCommand = useUnmountCommand();

  return (
    <>
      {[...headlessCommandContextApis.entries()].map(
        ([commandMenuItemId, context]) => {
          const command =
            ENGINE_COMPONENT_KEY_COMPONENT_MAP[context.engineComponentKey];

          return (
            <ContextStoreComponentInstanceContext.Provider
              key={commandMenuItemId}
              value={{ instanceId: context.contextStoreInstanceId }}
            >
              <CommandComponentInstanceContext.Provider
                value={{ instanceId: commandMenuItemId }}
              >
                <CommandMenuItemErrorBoundary
                  shouldReportToSentry
                  onError={() => unmountCommand(commandMenuItemId)}
                >
                  {isDefined(context.splitViewPane) ? (
                    <SplitViewCommandScope pane={context.splitViewPane}>
                      {command}
                    </SplitViewCommandScope>
                  ) : (
                    command
                  )}
                </CommandMenuItemErrorBoundary>
              </CommandComponentInstanceContext.Provider>
            </ContextStoreComponentInstanceContext.Provider>
          );
        },
      )}
    </>
  );
};
