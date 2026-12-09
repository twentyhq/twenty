import { type ReactNode } from 'react';
import { useLingui } from '@lingui/react/macro';
import { type AiChatAssistantProfile } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { AssistantAvatar } from 'twenty-ui/components/assistant-avatar';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconColorSwatch, IconMoodSmile } from 'twenty-ui/icon';
import { AgentAvatarPickerPage } from '@/ai-chat/components/AgentAvatarPickerPage';
import { AI_CHAT_ASSISTANT_AVATAR_COLOR_LABELS } from '@/ai-chat/constants/AiChatAssistantAvatarColorLabels';
import { AI_CHAT_ASSISTANT_AVATAR_FACE_LABELS } from '@/ai-chat/constants/AiChatAssistantAvatarFaceLabels';
import { AI_CHAT_ASSISTANT_AVATAR_SHAPE_LABELS } from '@/ai-chat/constants/AiChatAssistantAvatarShapeLabels';

type AvatarAppearance = Pick<
  AiChatAssistantProfile,
  'avatarShape' | 'avatarColor' | 'avatarFace'
>;

type AgentAvatarPickerMenuProps = {
  value: AvatarAppearance;
  onChange: (patch: Partial<AvatarAppearance>) => void;
  disabled: boolean;
  header?: ReactNode;
  footer?: ReactNode;
};

export const AgentAvatarPickerMenu = ({
  value,
  onChange,
  disabled,
  header,
  footer,
}: AgentAvatarPickerMenuProps) => {
  const { t } = useLingui();
  return (
    <>
      <Dropdown.Page id="root">
        {isDefined(header) && (
          <>
            <Dropdown.Section>{header}</Dropdown.Section>
            <Dropdown.Separator />
          </>
        )}
        <Dropdown.Section>
          <Dropdown.ActionItem
            page="avatarShape"
            startIcon={
              <AssistantAvatar
                shape={value.avatarShape}
                color={value.avatarColor}
                face={value.avatarFace}
                size={16}
              />
            }
            description={t(
              AI_CHAT_ASSISTANT_AVATAR_SHAPE_LABELS[value.avatarShape],
            )}
            descriptionPlacement="end"
          >
            {t`Shape`}
          </Dropdown.ActionItem>
          <Dropdown.ActionItem
            page="avatarColor"
            startIcon={<IconColorSwatch />}
            description={t(
              AI_CHAT_ASSISTANT_AVATAR_COLOR_LABELS[value.avatarColor],
            )}
            descriptionPlacement="end"
          >
            {t`Color`}
          </Dropdown.ActionItem>
          <Dropdown.ActionItem
            page="avatarFace"
            startIcon={<IconMoodSmile />}
            description={t(
              AI_CHAT_ASSISTANT_AVATAR_FACE_LABELS[value.avatarFace],
            )}
            descriptionPlacement="end"
          >
            {t`Face`}
          </Dropdown.ActionItem>
        </Dropdown.Section>
        {isDefined(footer) && (
          <>
            <Dropdown.Separator />
            <Dropdown.Section>{footer}</Dropdown.Section>
          </>
        )}
      </Dropdown.Page>
      <AgentAvatarPickerPage
        attribute="avatarShape"
        title={t`Shape`}
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
      <AgentAvatarPickerPage
        attribute="avatarColor"
        title={t`Color`}
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
      <AgentAvatarPickerPage
        attribute="avatarFace"
        title={t`Face`}
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
    </>
  );
};
