import styled from '@emotion/styled';
import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { InstagramChatPicker } from 'src/front-components/components/InstagramChatPicker';
import { InstagramImportPolicyIcon } from 'src/front-components/components/InstagramImportPolicyIcon';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';
import { type InstagramImportPolicy } from 'src/types/instagram-import-policy.type';
import { type InstagramSelectedChat } from 'src/types/instagram-selected-chat.type';

const StyledStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[4]};
`;

type InstagramImportSectionProps = {
  connectedAccountId: string;
  importPolicy: InstagramImportPolicy;
  selectedChats: InstagramSelectedChat[];
  onChange: (importPolicy: InstagramImportPolicy) => void;
  onSelectedChatsChange: (selectedChats: InstagramSelectedChat[]) => void;
};

export const InstagramImportSection = ({
  connectedAccountId,
  importPolicy,
  selectedChats,
  onChange,
  onSelectedChatsChange,
}: InstagramImportSectionProps) => (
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
            cardMedia: <InstagramImportPolicyIcon importPolicy="ALL" />,
            title: t('All chats'),
            description: t('Import every conversation'),
          },
          {
            value: 'CONTACTS_ONLY',
            cardMedia: (
              <InstagramImportPolicyIcon importPolicy="CONTACTS_ONLY" />
            ),
            title: t('Contacts only'),
            description: t('Import chats with people already in Twenty'),
          },
          {
            value: 'SELECTED',
            cardMedia: <InstagramImportPolicyIcon importPolicy="SELECTED" />,
            title: t('Selected chats'),
            description: t('Import only the conversations you pick'),
            cardContentExpanded: (
              <InstagramChatPicker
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
