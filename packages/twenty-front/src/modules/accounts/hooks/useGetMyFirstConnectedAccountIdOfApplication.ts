import { myConnectedAccountsState } from '@/accounts/states/myConnectedAccountsState';
import { filterActiveConnectedAccountsOfApplication } from '@/accounts/utils/filterActiveConnectedAccountsOfApplication';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useGetMyFirstConnectedAccountIdOfApplication = () => {
  const myConnectedAccounts = useAtomStateValue(myConnectedAccountsState);
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);

  return (applicationId: string | undefined) =>
    filterActiveConnectedAccountsOfApplication({
      connectedAccounts: myConnectedAccounts,
      applicationId,
    }).find(
      (connectedAccount) =>
        connectedAccount.userWorkspaceId ===
        currentWorkspaceMember?.userWorkspaceId,
    )?.id;
};
