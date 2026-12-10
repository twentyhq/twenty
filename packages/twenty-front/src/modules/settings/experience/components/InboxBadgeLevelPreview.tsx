import { styled } from '@linaria/react';
import {
  INBOX_ATTENTION_LEVEL,
  type InboxAttentionLevel,
} from 'twenty-shared/ai';
import { Badge } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

import { StyledInboxAttentionBadgeDot } from '@/inbox/components/StyledInboxAttentionBadgeDot';
import { INBOX_ATTENTION_LEVEL_BADGE_COLORS } from '@/inbox/constants/InboxAttentionLevelBadgeColors';

const StyledBadgeContainer = styled.span`
  align-items: center;
  display: flex;
  justify-content: center;
  width: calc(${themeCssVariables.icon.size.md} * 1px);
`;

type InboxBadgeLevelPreviewProps = {
  level: InboxAttentionLevel;
};

export const InboxBadgeLevelPreview = ({
  level,
}: InboxBadgeLevelPreviewProps) => (
  <StyledBadgeContainer aria-hidden="true">
    <Badge
      size="xs"
      shape="circle"
      color={
        level === INBOX_ATTENTION_LEVEL.GRAY
          ? 'gray'
          : INBOX_ATTENTION_LEVEL_BADGE_COLORS[level]
      }
    >
      {level !== INBOX_ATTENTION_LEVEL.NONE && <StyledInboxAttentionBadgeDot />}
    </Badge>
  </StyledBadgeContainer>
);
