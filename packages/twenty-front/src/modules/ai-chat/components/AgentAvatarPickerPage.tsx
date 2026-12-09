import { useAgentPickerPreview } from '@/object-core/agents/hooks/useAgentPickerPreview';
import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';
import { AgentAvatarPickerOptionPreview } from '@/ai-chat/components/AgentAvatarPickerOptionPreview';
import { AI_CHAT_ASSISTANT_AVATAR_COLOR_LABELS } from '@/ai-chat/constants/AiChatAssistantAvatarColorLabels';
import { AI_CHAT_ASSISTANT_AVATAR_FACE_LABELS } from '@/ai-chat/constants/AiChatAssistantAvatarFaceLabels';
import { AI_CHAT_ASSISTANT_AVATAR_SHAPE_LABELS } from '@/ai-chat/constants/AiChatAssistantAvatarShapeLabels';
import {
  AI_CHAT_ASSISTANT_AVATAR_COLORS,
  AI_CHAT_ASSISTANT_AVATAR_FACES,
  AI_CHAT_ASSISTANT_AVATAR_SHAPES,
  type AiChatAssistantProfile,
} from 'twenty-shared/ai';

type AgentAvatarPickerPageProps = {
  attribute: 'avatarShape' | 'avatarColor' | 'avatarFace';
  title: string;
  value: Pick<
    AiChatAssistantProfile,
    'avatarShape' | 'avatarColor' | 'avatarFace'
  >;
  onChange: (
    value: Partial<
      Pick<AiChatAssistantProfile, 'avatarShape' | 'avatarColor' | 'avatarFace'>
    >,
  ) => void;
  disabled: boolean;
};

export const AgentAvatarPickerPage = ({
  attribute,
  title,
  value,
  onChange,
  disabled,
}: AgentAvatarPickerPageProps) => {
  const { t } = useLingui();
  const { previewId, previewEvents } = useAgentPickerPreview();
  const optionsByAttribute = {
    avatarShape: AI_CHAT_ASSISTANT_AVATAR_SHAPES.map((shape) => ({
      key: shape,
      label: t(AI_CHAT_ASSISTANT_AVATAR_SHAPE_LABELS[shape]),
      profile: { ...value, avatarShape: shape },
      patch: { avatarShape: shape },
    })),
    avatarColor: AI_CHAT_ASSISTANT_AVATAR_COLORS.map((color) => ({
      key: color,
      label: t(AI_CHAT_ASSISTANT_AVATAR_COLOR_LABELS[color]),
      profile: { ...value, avatarColor: color },
      patch: { avatarColor: color },
    })),
    avatarFace: AI_CHAT_ASSISTANT_AVATAR_FACES.map((face) => ({
      key: face,
      label: t(AI_CHAT_ASSISTANT_AVATAR_FACE_LABELS[face]),
      profile: { ...value, avatarFace: face },
      patch: { avatarFace: face },
    })),
  };

  return (
    <Dropdown.Page id={attribute} type="menu">
      <Dropdown.Back aria-label={t`Back to customization`}>
        {title}
      </Dropdown.Back>
      <Dropdown.Section
        onPointerMove={previewEvents.onPointerMove}
        onPointerLeave={previewEvents.onPointerLeave}
        onFocus={previewEvents.onFocus}
        onBlur={previewEvents.onBlur}
      >
        {optionsByAttribute[attribute].map((option) => (
          <Dropdown.OptionItem
            key={option.key}
            data-agent-preview-id={option.key}
            selected={value[attribute] === option.key}
            aria-disabled={disabled || undefined}
            closeOnSelect={false}
            onSelect={() => {
              if (!disabled && value[attribute] !== option.key) {
                onChange(option.patch);
              }
            }}
            startIcon={
              <AgentAvatarPickerOptionPreview
                value={option.profile}
                isPreviewingIdle={
                  attribute === 'avatarShape' && previewId === option.key
                }
                isColorPreview={attribute === 'avatarColor'}
              />
            }
          >
            {option.label}
          </Dropdown.OptionItem>
        ))}
      </Dropdown.Section>
    </Dropdown.Page>
  );
};
