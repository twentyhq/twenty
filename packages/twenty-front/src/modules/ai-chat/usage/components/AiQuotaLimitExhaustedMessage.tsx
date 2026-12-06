import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { ChatErrorMessage } from '@/ai-chat/components/ChatErrorMessage';
import { type AiChatError } from '@/ai-chat/types/AiChatError';
import { useManageUsageLimitsButton } from '@/settings/billing/hooks/useManageUsageLimitsButton';

type AiQuotaLimitExhaustedMessageProps = {
  error: AiChatError;
};

export const AiQuotaLimitExhaustedMessage = ({
  error,
}: AiQuotaLimitExhaustedMessageProps) => {
  const { t } = useLingui();

  const manageLimitsButton = useManageUsageLimitsButton();

  return (
    <ChatErrorMessage
      error={error}
      hint={
        isDefined(manageLimitsButton)
          ? undefined
          : t`Ask an admin to raise the limit.`
      }
      action={manageLimitsButton}
    />
  );
};
