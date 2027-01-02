import { SettingsAccountsChannelSyncSection } from '@/settings/accounts/components/SettingsAccountsChannelSyncSection';
import { useMutation } from '@apollo/client/react';
import { styled } from '@linaria/react';
import {
  type MessageChannelContactAutoCreationPolicy,
  MessageChannelType,
  type MessageFolderImportPolicy,
} from 'twenty-shared/types';
import { Section } from 'twenty-ui/components/layout';
import { IconBriefcase, IconUsers } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { type MessageChannel } from '@/accounts/types/MessageChannel';
import { SettingsAccountsMessageAutoCreationCard } from '@/settings/accounts/components/SettingsAccountsMessageAutoCreationCard';
import { SettingsAccountsMessageFolderCard } from '@/settings/accounts/components/SettingsAccountsMessageFolderCard';
import { SettingsAccountsMessageVisibilityCard } from '@/settings/accounts/components/SettingsAccountsMessageVisibilityCard';
import { UPDATE_MESSAGE_CHANNEL } from '@/settings/accounts/graphql/mutations/updateMessageChannel';
import { useChannelVisibilityDescription } from '@/settings/accounts/hooks/useChannelVisibilityDescription';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { type MessageChannelVisibility } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

type SettingsAccountsMessageChannelDetailsProps = {
  messageChannel: Pick<
    MessageChannel,
    | 'id'
    | 'visibility'
    | 'contactAutoCreationPolicy'
    | 'excludeNonProfessionalEmails'
    | 'excludeGroupEmails'
    | 'isSyncEnabled'
    | 'messageFolderImportPolicy'
    | 'type'
  >;
  shouldShowSyncSetting?: boolean;
};

type MessageChannelUpdateInput = Partial<{
  visibility: MessageChannelVisibility;
  contactAutoCreationPolicy: MessageChannelContactAutoCreationPolicy;
  excludeGroupEmails: boolean;
  isSyncEnabled: boolean;
  excludeNonProfessionalEmails: boolean;
  messageFolderImportPolicy: MessageFolderImportPolicy;
}>;

const StyledDetailsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[6]};
`;

export const SettingsAccountsMessageChannelDetails = ({
  messageChannel,
  shouldShowSyncSetting = false,
}: SettingsAccountsMessageChannelDetailsProps) => {
  const { t } = useLingui();
  const isGroupMailbox = messageChannel.type === MessageChannelType.EMAIL_GROUP;
  const visibilityDescription = useChannelVisibilityDescription({
    channelKind: 'message',
    shouldSkipQuery: isGroupMailbox,
  });
  const [updateMessageChannel] = useMutation(UPDATE_MESSAGE_CHANNEL);

  const updateChannel = (update: MessageChannelUpdateInput) => {
    updateMessageChannel({
      variables: { input: { id: messageChannel.id, update } },
    });
  };

  const supportsFolderImportPolicy =
    messageChannel.type === MessageChannelType.EMAIL;

  return (
    <StyledDetailsContainer>
      {shouldShowSyncSetting && (
        <SettingsAccountsChannelSyncSection
          sectionDescription={t`Pause or resume importing emails from this account`}
          switchTitle={t`Sync emails`}
          switchDescription={t`Import new emails from this account`}
          isSyncEnabled={messageChannel.isSyncEnabled}
          onIsSyncEnabledChange={(isSyncEnabled) =>
            updateChannel({ isSyncEnabled })
          }
        />
      )}
      {supportsFolderImportPolicy && (
        <Section.Root>
          <Section.Header
            title={t`Import`}
            description={
              shouldShowSyncSetting
                ? t`Emails from the blocklist will be ignored regardless of this setting.`
                : t`Emails from the blocklist will be ignored. Manage blocklist on the "Accounts" setting page.`
            }
          />
          <SettingsAccountsMessageFolderCard
            onChange={(messageFolderImportPolicy) =>
              updateChannel({ messageFolderImportPolicy })
            }
            value={messageChannel.messageFolderImportPolicy}
          />
        </Section.Root>
      )}
      {!isGroupMailbox && (
        <Section.Root>
          <Section.Header
            title={t`Visibility`}
            description={visibilityDescription}
          />
          <SettingsAccountsMessageVisibilityCard
            value={messageChannel.visibility}
            onChange={(visibility) => updateChannel({ visibility })}
          />
        </Section.Root>
      )}
      <Section.Root>
        <Section.Header
          title={t`Contact auto-creation`}
          description={t`Automatically create People records when receiving or sending emails`}
        />
        <SettingsAccountsMessageAutoCreationCard
          value={messageChannel.contactAutoCreationPolicy}
          onChange={(contactAutoCreationPolicy) =>
            updateChannel({ contactAutoCreationPolicy })
          }
        />
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t`Options`}
          description={t`Configure what emails should get synced`}
        />
        <Card.Root>
          <SettingsOptionCardContentSwitch
            Icon={IconUsers}
            title={t`Exclude group emails`}
            description={t`Don't import emails from team@ support@ noreply@...`}
            divider
            checked={messageChannel.excludeGroupEmails}
            onChange={() =>
              updateChannel({
                excludeGroupEmails: !messageChannel.excludeGroupEmails,
              })
            }
          />
          <SettingsOptionCardContentSwitch
            Icon={IconBriefcase}
            title={t`Exclude non-professional emails`}
            description={t`Don't create contacts from/to Gmail, Outlook emails`}
            checked={messageChannel.excludeNonProfessionalEmails}
            onChange={() =>
              updateChannel({
                excludeNonProfessionalEmails:
                  !messageChannel.excludeNonProfessionalEmails,
              })
            }
          />
        </Card.Root>
      </Section.Root>
    </StyledDetailsContainer>
  );
};
