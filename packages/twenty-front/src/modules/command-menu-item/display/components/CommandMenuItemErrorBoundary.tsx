import { CommandComponentInstanceContext } from '@/command-menu-item/engine-command/states/contexts/CommandComponentInstanceContext';
import { captureException } from '@/error-handler/utils/sentryReporter';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { type ReactNode } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useToast } from 'twenty-ui/components/feedback';

type CommandMenuItemErrorBoundaryProps = {
  children: ReactNode;
  shouldReportToSentry?: boolean;
  onError?: () => void;
};

export const CommandMenuItemErrorBoundary = ({
  children,
  shouldReportToSentry = false,
  onError,
}: CommandMenuItemErrorBoundaryProps) => {
  const { enqueueToast } = useToast();

  const commandMenuItemId = useAvailableComponentInstanceIdOrThrow(
    CommandComponentInstanceContext,
  );

  const handleError = (error: Error) => {
    enqueueToast({ status: 'error', children: error.message });

    if (shouldReportToSentry) {
      captureException(error, (scope) => {
        scope.setTag('component', 'CommandMenuItem');

        return scope;
      });
    }

    onError?.();
  };

  return (
    <ErrorBoundary
      fallbackRender={() => null}
      onError={handleError}
      resetKeys={[commandMenuItemId]}
    >
      {children}
    </ErrorBoundary>
  );
};
