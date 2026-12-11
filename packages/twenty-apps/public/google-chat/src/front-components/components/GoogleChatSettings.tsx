import 'twenty-ui/style.css';
import 'twenty-ui/theme-dark.css';
import 'twenty-ui/theme-light.css';

import styled from '@emotion/styled';
import { themeCssVariables } from 'twenty-ui/theme';

import { GoogleChatConnection } from 'src/front-components/components/GoogleChatConnection';
import { GoogleChatUserLinksList } from 'src/front-components/components/GoogleChatUserLinksList';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[8]};
  width: 100%;
`;

export const GoogleChatSettings = () => (
  <StyledContainer>
    <GoogleChatConnection />
    <GoogleChatUserLinksList />
  </StyledContainer>
);
