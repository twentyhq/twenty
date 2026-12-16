import 'twenty-ui/style.css';
import 'twenty-ui/theme-dark.css';
import 'twenty-ui/theme-light.css';

import styled from '@emotion/styled';
import { useTranslate } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components';
import { themeCssVariables } from 'twenty-ui/theme';

import { TelegramUserLinksList } from 'src/front-components/components/TelegramUserLinksList';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[8]};
  width: 100%;
`;

export const TelegramSettings = () => {
  const { t } = useTranslate();

  return (
    <StyledContainer>
      <Section.Root>
        <Section.Header
          title={t('Your Telegram account')}
          description={t(
            'Connect with Telegram from the connections of this app. If the bot does not write to you after you connect, open its chat in Telegram and press Start.',
          )}
        />
      </Section.Root>
      <TelegramUserLinksList />
    </StyledContainer>
  );
};
