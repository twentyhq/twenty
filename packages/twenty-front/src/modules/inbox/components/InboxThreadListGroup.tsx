import { styled } from '@linaria/react';
import { type ReactNode, useId } from 'react';
import { Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledGroup = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[0.5]};
`;

const StyledTitle = styled.h3`
  margin: 0 0 ${themeCssVariables.spacing[1.5]};
  padding: 0 ${themeCssVariables.spacing[1]};
`;

type InboxThreadListGroupProps = {
  title: string;
  children: ReactNode;
};

export const InboxThreadListGroup = ({
  title,
  children,
}: InboxThreadListGroupProps) => {
  const titleId = useId();

  return (
    <StyledGroup aria-labelledby={titleId}>
      <Text
        render={<StyledTitle />}
        id={titleId}
        size="sm"
        weight="semibold"
        color="tertiary"
      >
        {title}
      </Text>
      {children}
    </StyledGroup>
  );
};
