import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { checkIfFeatureFlagIsEnabledOnWorkspace } from '@/workspace/utils/checkIfFeatureFlagIsEnabledOnWorkspace';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const shouldUseInboxRecordRoutesSelector = createAtomSelector<boolean>({
  key: 'shouldUseInboxRecordRoutesSelector',
  get: ({ get }) => {
    const currentWorkspace = get(currentWorkspaceState);

    return (
      checkIfFeatureFlagIsEnabledOnWorkspace(
        FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        currentWorkspace,
      ) &&
      checkIfFeatureFlagIsEnabledOnWorkspace(
        FeatureFlagKey.IS_INBOX_VIEWS_ENABLED,
        currentWorkspace,
      )
    );
  },
});
