import { getWorkspaceAiDataPolicy } from '@/ai/utils/getWorkspaceAiDataPolicy';
import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isCurrentUserLoadedState } from '@/auth/states/isCurrentUserLoadedState';
import { sentryConfigState } from '@/client-config/states/sentryConfigState';
import { SENTRY_REPLAY_IGNORE_MUTATIONS_ATTRIBUTE } from '@/error-handler/constants/SentryReplayIgnoreMutationsAttribute';
import { type SentrySdk } from '@/error-handler/types/SentrySdk';
import {
  initializeSentry,
  setSentryUser,
} from '@/error-handler/utils/sentryReporter';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useEffect, useState } from 'react';
import { isAiContentRecordingAllowed } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

export const SentryInitEffect = () => {
  const sentryConfig = useAtomStateValue(sentryConfigState);

  const currentUser = useAtomStateValue(currentUserState);
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const isCurrentUserLoaded = useAtomStateValue(isCurrentUserLoadedState);

  const [sentrySdk, setSentrySdk] = useState<SentrySdk | null>(null);
  const [isSentryUserDefined, setIsSentryUserDefined] = useState(false);

  useEffect(() => {
    if (isDefined(sentryConfig)) {
      void initializeSentry(sentryConfig).then(setSentrySdk);
    }
  }, [sentryConfig]);

  useEffect(() => {
    if (!isDefined(currentUser)) {
      setSentryUser(null);
    } else if (!isSentryUserDefined) {
      setSentryUser({
        id: currentUser.id,
        workspaceId: currentWorkspace?.id,
        workspaceMemberId: currentWorkspaceMember?.id,
      });
      setIsSentryUserDefined(true);
    }
  }, [
    currentUser,
    currentWorkspace,
    currentWorkspaceMember,
    isSentryUserDefined,
  ]);

  useEffect(() => {
    const syncSessionReplayWithSharing = async () => {
      if (
        !isDefined(sentrySdk) ||
        !isCurrentUserLoaded ||
        !isDefined(currentWorkspace)
      ) {
        return;
      }

      const replay = sentrySdk.getReplay();

      if (
        !isAiContentRecordingAllowed(getWorkspaceAiDataPolicy(currentWorkspace))
      ) {
        await replay?.stop();

        return;
      }

      if (!isDefined(replay)) {
        sentrySdk.addIntegration(
          sentrySdk.replayIntegration({
            _experiments: {
              ignoreMutations: [
                `[${SENTRY_REPLAY_IGNORE_MUTATIONS_ATTRIBUTE}]`,
              ],
            },
          }),
        );

        return;
      }

      if (!isDefined(replay.getReplayId())) {
        replay.startBuffering();
      }
    };

    void syncSessionReplayWithSharing();
  }, [sentrySdk, currentWorkspace, isCurrentUserLoaded]);

  return <></>;
};
