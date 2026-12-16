import { AgentAvatarPickerMenu } from '@/ai-chat/components/AgentAvatarPickerMenu';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  AssistantAvatar,
  type AssistantAvatarSize,
} from 'twenty-ui/components/assistant-avatar';
import { Dropdown } from 'twenty-ui/components/navigation';

import { useUpdateCoreAgentAvatar } from '@/object-core/agents/hooks/useUpdateCoreAgentAvatar';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { getCoreAgentAvatar } from '@/object-core/agents/utils/getCoreAgentAvatar';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';

const StyledAvatarButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  display: flex;
  padding: 0;
`;

const StyledPopupContent = styled.div`
  display: contents;
`;

type CoreAgentAvatarPickerProps = {
  agent: CoreAgent;
  isReadOnly: boolean;
  size: AssistantAvatarSize;
};

export const CoreAgentAvatarPicker = ({
  agent,
  isReadOnly,
  size,
}: CoreAgentAvatarPickerProps) => {
  const { t } = useLingui();
  const { updateCoreAgentAvatar, isSaving } = useUpdateCoreAgentAvatar(agent);

  const { color, shape, face } = getCoreAgentAvatar({
    agentId: agent.id,
    avatarColor: agent.avatarColor,
    avatarShape: agent.avatarShape,
    avatarFace: agent.avatarFace,
  });
  const dropdownId = `core-agent-avatar-picker-${agent.id}`;

  const avatar = (
    <AssistantAvatar
      activity="idle"
      color={color}
      shape={shape}
      face={face}
      size={size}
    />
  );

  if (isReadOnly) {
    return avatar;
  }

  return (
    <DropdownRoot dropdownId={dropdownId} type="panel">
      <Dropdown.Trigger
        render={
          <StyledAvatarButton type="button" aria-label={t`Change avatar`}>
            {avatar}
          </StyledAvatarButton>
        }
      />
      <DropdownContent aria-label={t`Avatar`} align="start" width={240}>
        <StyledPopupContent data-click-outside-id={dropdownId}>
          <AgentAvatarPickerMenu
            value={{ avatarColor: color, avatarShape: shape, avatarFace: face }}
            disabled={isSaving}
            onChange={updateCoreAgentAvatar}
          />
        </StyledPopupContent>
      </DropdownContent>
    </DropdownRoot>
  );
};
