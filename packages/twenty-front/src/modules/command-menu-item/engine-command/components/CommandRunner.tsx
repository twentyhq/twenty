import { CommandMenuItemErrorBoundary } from '@/command-menu-item/display/components/CommandMenuItemErrorBoundary';
import { CommandPaneNavigatorProvider } from '@/command-menu-item/engine-command/components/CommandPaneNavigatorProvider';
import { ENGINE_COMPONENT_KEY_COMPONENT_MAP } from '@/command-menu-item/engine-command/constants/EngineComponentKeyHeadlessComponentMap';
import { useUnmountCommand } from '@/command-menu-item/engine-command/hooks/useUnmountEngineCommand';
import { CommandComponentInstanceContext } from '@/command-menu-item/engine-command/states/contexts/CommandComponentInstanceContext';
import { headlessCommandContextApisState } from '@/command-menu-item/engine-command/states/headlessCommandContextApisState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import {
  EngineComponentKey,
  FeatureFlagKey,
} from '~/generated-metadata/graphql';

export const CommandRunner = () => {
  const headlessCommandContextApis = useAtomStateValue(
    headlessCommandContextApisState,
  );
  const unmountCommand = useUnmountCommand();
  const isFrontComponentDockEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_FRONT_COMPONENT_DOCK_ENABLED,
  );

  return (
    <>
      {[...headlessCommandContextApis.entries()].map(
        ([commandMenuItemId, context]) => (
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
                <CommandPaneNavigatorProvider
                  // A docked component outlives the pane it was run from, and
                  // a changing pane would remount it.
                  sourcePanePage={
                    isFrontComponentDockEnabled &&
                    context.engineComponentKey ===
                      EngineComponentKey.FRONT_COMPONENT_RENDERER
                      ? null
                      : context.sourcePanePage
                  }
                >
                  {
                    ENGINE_COMPONENT_KEY_COMPONENT_MAP[
                      context.engineComponentKey
                    ]
                  }
                </CommandPaneNavigatorProvider>
              </CommandMenuItemErrorBoundary>
            </CommandComponentInstanceContext.Provider>
          </ContextStoreComponentInstanceContext.Provider>
        ),
      )}
    </>
  );
};
