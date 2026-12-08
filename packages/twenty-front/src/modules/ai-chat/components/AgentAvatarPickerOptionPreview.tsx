import { type AiChatAssistantProfile } from 'twenty-shared/ai';
import { AssistantAvatar } from 'twenty-ui/components/assistant-avatar';
import { ColorSample } from 'twenty-ui/primitives/data-display';

type AgentAvatarPickerOptionPreviewProps = {
  value: Pick<
    AiChatAssistantProfile,
    'avatarColor' | 'avatarShape' | 'avatarFace'
  >;
  isColorPreview: boolean;
  isPreviewingIdle: boolean;
};

export const AgentAvatarPickerOptionPreview = ({
  value,
  isColorPreview,
  isPreviewingIdle,
}: AgentAvatarPickerOptionPreviewProps) => {
  if (isColorPreview) {
    return <ColorSample colorName={value.avatarColor} variant="circle" />;
  }

  return (
    <AssistantAvatar
      activity={isPreviewingIdle ? 'idle' : 'static'}
      shape={value.avatarShape}
      color={value.avatarColor}
      face={value.avatarFace}
      size={16}
    />
  );
};
