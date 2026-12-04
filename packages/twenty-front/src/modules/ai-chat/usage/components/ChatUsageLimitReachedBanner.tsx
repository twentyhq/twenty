import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { ChatInlineBanner } from '@/ai-chat/components/ChatInlineBanner';
import { useManageUsageLimitsButton } from '@/settings/billing/hooks/useManageUsageLimitsButton';

export const ChatUsageLimitReachedBanner = () => {
  const { t } = useLingui();

  const manageLimitsButton = useManageUsageLimitsButton();

  return (
    <ChatInlineBanner action={manageLimitsButton}>
      {isDefined(manageLimitsButton)
        ? t`AI usage limit reached for this period.`
        : t`AI usage limit reached. Ask an admin to raise the limit.`}
    </ChatInlineBanner>
  );
};
