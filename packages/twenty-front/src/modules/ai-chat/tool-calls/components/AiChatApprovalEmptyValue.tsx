import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledEmptyValue = styled.span`
  color: ${themeCssVariables.font.color.light};
`;

export const AiChatApprovalEmptyValue = () => {
  const { t } = useLingui();

  return <StyledEmptyValue>{t`Empty`}</StyledEmptyValue>;
};
