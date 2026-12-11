import { styled } from '@linaria/react';
import { type InboxAttentionLevel } from 'twenty-shared/ai';
import { Badge } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

import { StyledInboxAttentionBadgeDot } from '@/inbox/components/StyledInboxAttentionBadgeDot';
import { INBOX_ATTENTION_LEVEL_BADGE_COLORS } from '@/inbox/constants/InboxAttentionLevelBadgeColors';

const StyledAttentionBadge = styled.span`
  display: flex;
  padding-right: calc(${themeCssVariables.spacing[1]} - 1px);
`;

type NavigationDrawerInboxAttentionBadgeProps = {
  attentionLevel: InboxAttentionLevel;
};

export const NavigationDrawerInboxAttentionBadge = ({
  attentionLevel,
}: NavigationDrawerInboxAttentionBadgeProps) => (
  <StyledAttentionBadge aria-hidden="true">
    <Badge color={INBOX_ATTENTION_LEVEL_BADGE_COLORS[attentionLevel]}>
      <StyledInboxAttentionBadgeDot />
    </Badge>
  </StyledAttentionBadge>
);
