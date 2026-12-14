import { myConnectedAccountsState } from '@/accounts/states/myConnectedAccountsState';
import { filterActiveConnectedAccountsOfApplication } from '@/accounts/utils/filterActiveConnectedAccountsOfApplication';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { buildAppEventWorkflowTrigger } from '@/workflow/workflow-trigger/utils/buildAppEventWorkflowTrigger';
import { getEventSchemaConnectionPropertyName } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

type AppEvent = Parameters<typeof buildAppEventWorkflowTrigger>[0] & {
  applicationId: string;
};

export const useBuildAppEventWorkflowTrigger = () => {
  const myConnectedAccounts = useAtomStateValue(myConnectedAccountsState);
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);

  return (appEvent: AppEvent) => {
    const appEventWorkflowTrigger = buildAppEventWorkflowTrigger(appEvent);

    const myFirstConnectedAccountId = isDefined(
      getEventSchemaConnectionPropertyName(appEvent.schema),
    )
      ? filterActiveConnectedAccountsOfApplication({
          connectedAccounts: myConnectedAccounts,
          applicationId: appEvent.applicationId,
        }).find(
          (connectedAccount) =>
            connectedAccount.userWorkspaceId ===
            currentWorkspaceMember?.userWorkspaceId,
        )?.id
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
