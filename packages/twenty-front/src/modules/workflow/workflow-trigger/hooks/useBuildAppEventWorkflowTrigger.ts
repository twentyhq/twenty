import { useGetMyFirstConnectedAccountIdOfApplication } from '@/accounts/hooks/useGetMyFirstConnectedAccountIdOfApplication';
import { buildAppEventWorkflowTrigger } from '@/workflow/workflow-trigger/utils/buildAppEventWorkflowTrigger';
import { getEventSchemaConnectionPropertyName } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

type AppEvent = Parameters<typeof buildAppEventWorkflowTrigger>[0] & {
  applicationId: string;
};

export const useBuildAppEventWorkflowTrigger = () => {
  const getMyFirstConnectedAccountIdOfApplication =
    useGetMyFirstConnectedAccountIdOfApplication();

  return (appEvent: AppEvent) => {
    const appEventWorkflowTrigger = buildAppEventWorkflowTrigger(appEvent);

    const myFirstConnectedAccountId = isDefined(
      getEventSchemaConnectionPropertyName(appEvent.schema),
    )
      ? getMyFirstConnectedAccountIdOfApplication(appEvent.applicationId)
      : undefined;

    return {
      ...appEventWorkflowTrigger,
      settings: {
        ...appEventWorkflowTrigger.settings,
        connectedAccountId: myFirstConnectedAccountId,
      },
    };
  };
};
