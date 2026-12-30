import { useLingui } from '@lingui/react/macro';
import { useId } from 'react';
import { type AgentHumanReview } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';
import { Avatar } from 'twenty-ui/primitives/data-display';

import { AiChatChannelIcon } from '@/ai-chat/threads/components/AiChatChannelIcon';
import { aiChatAccessibleChannelsSelector } from '@/ai-chat/threads/states/selectors/aiChatAccessibleChannelsSelector';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { Select } from '@/ui/input/components/Select';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type AgentReviewer = AgentHumanReview['reviewer'];

const getReviewerId = (reviewer: AgentReviewer): string =>
  reviewer.type === 'INBOX_CHANNEL'
    ? reviewer.inboxChannelId
    : reviewer.workspaceMemberId;

type CoreAgentReviewerSelectProps = {
  reviewer: AgentReviewer | null;
  onChange: (reviewer: AgentReviewer | null) => void;
  disabled: boolean;
};

export const CoreAgentReviewerSelect = ({
  reviewer,
  onChange,
  disabled,
}: CoreAgentReviewerSelectProps) => {
  const { t } = useLingui();
  const dropdownId = useId();
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const aiChatAccessibleChannels = useAtomStateValue(
    aiChatAccessibleChannelsSelector,
  );

  const reviewerOptions = [
    ...currentWorkspaceMembers.map((workspaceMember) => {
      const label = getWorkspaceMemberNameOrEmail(workspaceMember);

      return {
        value: workspaceMember.id,
        label,
        LeftComponent: (
          <Avatar
            name={label}
            colorSeed={workspaceMember.id}
            src={getAbsoluteImageUrl(workspaceMember.avatarUrl)}
            size="sm"
            shape="circle"
          />
        ),
        reviewer: {
          type: 'WORKSPACE_MEMBER',
          workspaceMemberId: workspaceMember.id,
        } satisfies AgentReviewer,
      };
    }),
    ...aiChatAccessibleChannels.map((channel) => ({
      value: channel.id,
      label: channel.name,
      contextualText: t`Channel`,
      LeftComponent: <AiChatChannelIcon channel={channel} />,
      reviewer: {
        type: 'INBOX_CHANNEL',
        inboxChannelId: channel.id,
      } satisfies AgentReviewer,
    })),
  ];

  return (
    <Select<string | null>
      dropdownId={dropdownId}
      label={t`Reviewer`}
      value={isDefined(reviewer) ? getReviewerId(reviewer) : null}
      pinnedOption={{ value: null, label: t`No one, the agent never asks` }}
      emptyOption={{ value: '', label: t`Reviewer not available` }}
      options={reviewerOptions}
      onChange={(selectedId) =>
        onChange(
          reviewerOptions.find(({ value }) => value === selectedId)?.reviewer ??
            null,
        )
      }
      dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
      withSearchInput
      needIconCheck
      fullWidth
      disabled={disabled}
    />
  );
};
