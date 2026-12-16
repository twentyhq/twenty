import { useLingui } from '@lingui/react/macro';
import {
  INBOX_ATTENTION_LEVEL,
  type InboxAttentionLevel,
} from 'twenty-shared/ai';
import { VisuallyHidden } from 'twenty-ui/primitives/accessibility';

import { INBOX_ATTENTION_LEVEL_LABELS } from '@/inbox/constants/InboxAttentionLevelLabels';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';

type NavigationDrawerInboxSectionAttentionDotProps = {
  attentionLevel: InboxAttentionLevel;
};

export const NavigationDrawerInboxSectionAttentionDot = ({
  attentionLevel,
}: NavigationDrawerInboxSectionAttentionDotProps) => {
  const { t } = useLingui();

  if (attentionLevel === INBOX_ATTENTION_LEVEL.NONE) {
    return null;
  }

  return (
    <>
      <StyledNavigationDrawerAttentionDot
        data-attention-level={attentionLevel}
        data-placement="inline"
        aria-hidden="true"
      />
      <VisuallyHidden>
        {t(INBOX_ATTENTION_LEVEL_LABELS[attentionLevel])}
      </VisuallyHidden>
    </>
  );
};
