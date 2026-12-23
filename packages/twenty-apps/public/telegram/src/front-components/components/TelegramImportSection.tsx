import styled from '@emotion/styled';
import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { TelegramChatPicker } from 'src/front-components/components/TelegramChatPicker';
import { TelegramImportPolicyIcon } from 'src/front-components/components/TelegramImportPolicyIcon';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';
import { type TelegramImportPolicy } from 'src/types/telegram-import-policy.type';
import { type TelegramSelectedChat } from 'src/types/telegram-selected-chat.type';

const StyledStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[4]};
`;

type TelegramImportSectionProps = {
  connectedAccountId: string;
  importPolicy: TelegramImportPolicy;
  selectedChats: TelegramSelectedChat[];
  onChange: (importPolicy: TelegramImportPolicy) => void;
  onSelectedChatsChange: (selectedChats: TelegramSelectedChat[]) => void;
};

export const TelegramImportSection = ({
  connectedAccountId,
  importPolicy,
  selectedChats,
  onChange,
  onSelectedChatsChange,
}: TelegramImportSectionProps) => (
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
            cardMedia: <TelegramImportPolicyIcon importPolicy="ALL" />,
            title: t('All chats'),
            description: t('Import every conversation'),
          },
          {
            value: 'CONTACTS_ONLY',
            cardMedia: (
              <TelegramImportPolicyIcon importPolicy="CONTACTS_ONLY" />
            ),
            title: t('Contacts only'),
            description: t('Import chats with people already in Twenty'),
          },
          {
            value: 'SELECTED',
            cardMedia: <TelegramImportPolicyIcon importPolicy="SELECTED" />,
            title: t('Selected chats'),
            description: t('Import only the conversations you pick'),
            cardContentExpanded: (
              <TelegramChatPicker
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
