import { AGENT_CHAT_ASSISTANT_NAME } from '@/ai-chat/constants/AiChatAssistantName';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { StyledSettingsSelectGroup } from '@/settings/components/SettingsOptions/StyledSettingsSelectGroup';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { useId } from 'react';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import {
  IconAlertTriangle,
  IconInbox,
  IconInfoCircle,
  IconMessage,
} from 'twenty-ui/icon';
import { VisuallyHidden } from 'twenty-ui/primitives/accessibility';
import { Card } from 'twenty-ui/primitives/surfaces';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';
import { SettingsAiBehaviorModeSelect } from '~/pages/settings/ai/components/SettingsAiBehaviorModeSelect';
import { AiChatAssistantMode } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

const BEHAVIOR_SELECT_CONTROL_WIDTH = 180;

type SettingsAiBehaviorSectionProps = {
  directMessageMode: AiChatAssistantMode | null;
  inboxMode: AiChatAssistantMode | null;
  onDirectMessageModeChange: (value: AiChatAssistantMode) => void;
  onInboxModeChange: (value: AiChatAssistantMode) => void;
  isLoading?: boolean;
  disabled?: boolean;
  errorMessage?: string;
  assistantName?: string;
  isJevAvailable?: boolean;
};

const StyledBehaviorMessages = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  margin-top: ${themeCssVariables.spacing[2]};
`;

export const SettingsAiBehaviorSection = ({
  directMessageMode,
  inboxMode,
  onDirectMessageModeChange,
  onInboxModeChange,
  isLoading = false,
  disabled = false,
  errorMessage,
  assistantName = AGENT_CHAT_ASSISTANT_NAME,
  isJevAvailable = true,
}: SettingsAiBehaviorSectionProps) => {
  const { t } = useLingui();
  const sectionId = useId();
  const directMessagesLabelId = `${sectionId}-direct-messages`;
  const inboxLabelId = `${sectionId}-inbox`;
  const helperId = `${sectionId}-helper`;
  const errorId = `${sectionId}-error`;
  const hasError = isNonEmptyString(errorMessage);
  const isDisabled = disabled || isLoading;
  const describedBy = hasError ? `${helperId} ${errorId}` : helperId;
  const loadingMessage = isLoading ? t`Loading behavior settings...` : '';
  const isAutomaticModeLimitedToMentions =
    !isJevAvailable &&
    (directMessageMode === AiChatAssistantMode.AUTOMATIC ||
      inboxMode === AiChatAssistantMode.AUTOMATIC);

  return (
    <Section.Root>
      <Section.Header
        title={t`Behavior`}
        description={t`Choose when ${assistantName} participates in conversations across your workspace`}
      />
      <Card.Root
        backgroundColor={themeCssVariables.background.secondary}
        aria-busy={isLoading}
      >
        <StyledSettingsSelectGroup controlWidth={BEHAVIOR_SELECT_CONTROL_WIDTH}>
          <SettingsOptionCardContentSelect
            Icon={IconMessage}
            title={<span id={directMessagesLabelId}>{t`DMs`}</span>}
            description={t`One-to-one conversations between people`}
            divider
          >
            <SettingsAiBehaviorModeSelect
              value={directMessageMode}
              onChange={onDirectMessageModeChange}
              labelledBy={directMessagesLabelId}
              describedBy={describedBy}
              disabled={isDisabled}
              isLoading={isLoading}
            />
          </SettingsOptionCardContentSelect>
          <SettingsOptionCardContentSelect
            Icon={IconInbox}
            title={<span id={inboxLabelId}>{t`Global inbox`}</span>}
            description={t`Other inbox conversations`}
          >
            <SettingsAiBehaviorModeSelect
              value={inboxMode}
              onChange={onInboxModeChange}
              labelledBy={inboxLabelId}
              describedBy={describedBy}
              disabled={isDisabled}
              isLoading={isLoading}
            />
          </SettingsOptionCardContentSelect>
        </StyledSettingsSelectGroup>
      </Card.Root>
      <StyledBehaviorMessages>
        <Text id={helperId} size="sm" color="tertiary">
          {t`Never keeps ${assistantName} out. Only when mentioned asks ${assistantName} to reply when tagged. Auto lets ${assistantName} decide when to reply. Chats with only you and ${assistantName} always get replies.`}
        </Text>
        {isLoading && (
          <Text aria-hidden size="sm" color="tertiary">
            {loadingMessage}
          </Text>
        )}
        <VisuallyHidden role="status">{loadingMessage}</VisuallyHidden>
        {isAutomaticModeLimitedToMentions && (
          <InlineBanner
            status="info"
            icon={<IconInfoCircle aria-hidden="true" />}
            embedded
          >
            <>{t`Auto relies on the Jev model, which this workspace can't use. ${assistantName} replies when mentioned, when no one else is in the chat, or to a follow-up on its last answer.`}</>
          </InlineBanner>
        )}
        {hasError && (
          <InlineBanner
            id={errorId}
            role="alert"
            status="error"
            icon={<IconAlertTriangle aria-hidden="true" />}
            embedded
          >
            <>{errorMessage}</>
          </InlineBanner>
        )}
      </StyledBehaviorMessages>
    </Section.Root>
  );
};
