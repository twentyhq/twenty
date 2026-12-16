import styled from '@emotion/styled';
import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { MessengerChatPicker } from 'src/front-components/components/MessengerChatPicker';
import { MessengerImportPolicyIcon } from 'src/front-components/components/MessengerImportPolicyIcon';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';
import { type MessengerImportPolicy } from 'src/types/messenger-import-policy.type';
import { type MessengerSelectedChat } from 'src/types/messenger-selected-chat.type';

const StyledStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[4]};
`;

type MessengerImportSectionProps = {
  connectedAccountId: string;
  importPolicy: MessengerImportPolicy;
  selectedChats: MessengerSelectedChat[];
  onChange: (importPolicy: MessengerImportPolicy) => void;
  onSelectedChatsChange: (selectedChats: MessengerSelectedChat[]) => void;
};

export const MessengerImportSection = ({
  connectedAccountId,
  importPolicy,
  selectedChats,
  onChange,
  onSelectedChatsChange,
}: MessengerImportSectionProps) => (
  <Section.Root>
    <Section.Header
      title={t('Import')}
      description={t(
        'Choose which conversations Twenty imports. New messages follow as they arrive.',
      )}
    />
    <StyledStack>
      <SettingsRadioCard
        value={importPolicy}
        onChange={onChange}
        options={[
          {
            value: 'ALL',
            cardMedia: <MessengerImportPolicyIcon importPolicy="ALL" />,
            title: t('All chats'),
            description: t('Import every conversation'),
          },
          {
            value: 'CONTACTS_ONLY',
            cardMedia: (
              <MessengerImportPolicyIcon importPolicy="CONTACTS_ONLY" />
            ),
            title: t('Contacts only'),
            description: t('Import chats with people already in Twenty'),
          },
          {
            value: 'SELECTED',
            cardMedia: <MessengerImportPolicyIcon importPolicy="SELECTED" />,
            title: t('Selected chats'),
            description: t('Import only the conversations you pick'),
            cardContentExpanded: (
              <MessengerChatPicker
                connectedAccountId={connectedAccountId}
                selectedChats={selectedChats}
                onChange={onSelectedChatsChange}
              />
            ),
          },
        ]}
      />
    </StyledStack>
  </Section.Root>
);
