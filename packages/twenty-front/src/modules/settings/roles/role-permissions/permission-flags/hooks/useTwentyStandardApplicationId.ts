import { isTwentyStandardApplication } from '@/applications/utils/isTwentyStandardApplication';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useTwentyStandardApplicationId = (): string | undefined =>
  useAtomStateValue(currentWorkspaceState)?.installedApplications.find(
    isTwentyStandardApplication,
  )?.id;
