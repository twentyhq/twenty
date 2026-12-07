import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { type InboxAttentionLevel } from 'twenty-shared/ai';
import { VisuallyHidden } from 'twenty-ui/primitives/accessibility';

import { INBOX_ATTENTION_LEVEL_LABELS } from '@/inbox/constants/InboxAttentionLevelLabels';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';

const StyledSectionAttentionDot = styled(StyledNavigationDrawerAttentionDot)`
  flex-shrink: 0;
  position: static;
`;

type NavigationDrawerInboxSectionAttentionDotProps = {
  attentionLevel: InboxAttentionLevel;
};

export const NavigationDrawerInboxSectionAttentionDot = ({
  attentionLevel,
}: NavigationDrawerInboxSectionAttentionDotProps) => {
  const { t } = useLingui();

  if (attentionLevel === 'NONE') {
    return null;
  }

  return (
    <>
      <StyledSectionAttentionDot
        data-attention-level={attentionLevel}
        aria-hidden="true"
      />
      <VisuallyHidden>
        {t(INBOX_ATTENTION_LEVEL_LABELS[attentionLevel])}
      </VisuallyHidden>
    </>
  );
};
