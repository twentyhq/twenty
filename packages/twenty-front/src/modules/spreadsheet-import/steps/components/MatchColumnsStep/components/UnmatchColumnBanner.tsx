import { styled } from '@linaria/react';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { IconChevronExpand } from 'twenty-ui/icon';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledTriggerButton = styled.button`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  text-align: start;
  width: 100%;
`;

const StyledText = styled.span`
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

type UnmatchColumnBannerProps = {
  message: string;
  allMatched: boolean;
  isExpanded: boolean;
};

export const UnmatchColumnBanner = ({
  message,
  allMatched,
  isExpanded,
}: UnmatchColumnBannerProps) => {
  const theme = useTheme();

  return (
    <InlineBanner embedded color={allMatched ? 'blue' : 'gray'}>
      <Collapsible.Trigger render={<StyledTriggerButton />}>
        <StyledText>{message}</StyledText>
        <IconChevronExpand isExpanded={isExpanded} size={theme.icon.size.md} />
      </Collapsible.Trigger>
    </InlineBanner>
  );
};
