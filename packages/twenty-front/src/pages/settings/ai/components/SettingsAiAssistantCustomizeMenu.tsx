import { useLingui } from '@lingui/react/macro';
import {
  INBOX_ASSISTANT_NAME as AGENT_CHAT_ASSISTANT_NAME,
  DEFAULT_AI_CHAT_ASSISTANT_PROFILE,
  type AiChatAssistantProfile,
} from 'twenty-shared/ai';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconHistory } from 'twenty-ui/icon';
import { AgentAvatarPickerMenu } from '@/ai-chat/components/AgentAvatarPickerMenu';
import { SettingsAiAssistantNameInput } from '~/pages/settings/ai/components/SettingsAiAssistantNameInput';

type SettingsAiAssistantCustomizeMenuProps = {
  value: AiChatAssistantProfile;
  onChange: (value: Partial<AiChatAssistantProfile>) => void;
  disabled: boolean;
};

export const SettingsAiAssistantCustomizeMenu = ({
  value,
  onChange,
  disabled,
}: SettingsAiAssistantCustomizeMenuProps) => {
  const { t } = useLingui();

  return (
    <AgentAvatarPickerMenu
      value={value}
      onChange={onChange}
      disabled={disabled}
      header={
        <SettingsAiAssistantNameInput
          key={value.displayName}
          value={value}
          onChange={onChange}
          disabled={disabled}
        />
      }
      footer={
        <Dropdown.ActionItem
          disabled={disabled}
          startIcon={<IconHistory />}
          onClick={() => onChange(DEFAULT_AI_CHAT_ASSISTANT_PROFILE)}
        >{t`Reset to ${AGENT_CHAT_ASSISTANT_NAME}`}</Dropdown.ActionItem>
      }
    />
  );
};
