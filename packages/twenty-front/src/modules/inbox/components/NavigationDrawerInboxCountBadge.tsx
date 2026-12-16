import { styled } from '@linaria/react';
import {
  INBOX_ATTENTION_LEVEL,
  type InboxAttentionLevel,
} from 'twenty-shared/ai';
import { Badge } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

import { INBOX_ATTENTION_LEVEL_BADGE_COLORS } from '@/inbox/constants/InboxAttentionLevelBadgeColors';

const StyledCount = styled.span`
  display: flex;
  padding-right: calc(${themeCssVariables.spacing[1]} - 1px);
`;

type NavigationDrawerInboxCountBadgeProps = {
  count: number;
  attentionLevel?: InboxAttentionLevel;
};

export const NavigationDrawerInboxCountBadge = ({
  count,
  attentionLevel = INBOX_ATTENTION_LEVEL.NONE,
}: NavigationDrawerInboxCountBadgeProps) => (
  <StyledCount>
    <Badge color={INBOX_ATTENTION_LEVEL_BADGE_COLORS[attentionLevel]}>
      {count}
    </Badge>
  </StyledCount>
);
