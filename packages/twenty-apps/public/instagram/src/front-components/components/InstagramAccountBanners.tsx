import styled from '@emotion/styled';
import { t } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

import { getInstagramHistoryImportErrorReason } from 'src/front-components/utils/get-instagram-history-import-error-reason.util';
import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';

const StyledBanners = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[2]};
`;

type InstagramAccountBannersProps = {
  isAuthFailed: boolean;
  historyImport: InstagramHistoryImportState | null;
  isImportRetrying: boolean;
  onRetryImport: () => void;
};

export const InstagramAccountBanners = ({
  isAuthFailed,
  historyImport,
  isImportRetrying,
  onRetryImport,
}: InstagramAccountBannersProps) => {
  const hasImportFailed =
    historyImport?.status === 'FAILED' ||
    historyImport?.status === 'PARTIALLY_FAILED';
  const importResumeAt =
    historyImport?.status === 'IMPORTING' ? historyImport.resumeAt : undefined;

  if (!isAuthFailed && !hasImportFailed && !isDefined(importResumeAt)) {
    return null;
  }

  return (
    <StyledBanners>
      {isAuthFailed && (
        <InlineBanner status="warning" fullWidth embedded>
          {t(
            'Instagram signed you out. Reconnect your account to keep syncing.',
          )}
        </InlineBanner>
      )}
      {hasImportFailed && (
        <InlineBanner
          status={
            historyImport.status === 'PARTIALLY_FAILED' ? 'warning' : 'error'
          }
          role="alert"
          fullWidth
          embedded
          action={
            <InlineBanner.Action
              onClick={onRetryImport}
              disabled={isImportRetrying}
            >
              {t('Retry')}
            </InlineBanner.Action>
          }
        >
          {historyImport.status === 'PARTIALLY_FAILED'
            ? t(
                '{failedCount} of {totalCount} past conversations could not be imported.',
                {
                  failedCount: historyImport.failedConversationCount ?? 0,
                  totalCount: historyImport.totalConversationCount ?? 0,
                },
              )
            : t('The import stopped before finishing.')}{' '}
          {getInstagramHistoryImportErrorReason(historyImport.error)}
        </InlineBanner>
      )}
      {isDefined(importResumeAt) && (
        <InlineBanner status="info" fullWidth embedded>
          {t(
            'Instagram limits how fast conversations can be imported. The import resumes {resumeAt}.',
            {
              resumeAt: new Date(importResumeAt).toLocaleString(undefined, {
                weekday: 'short',
                hour: 'numeric',
                minute: '2-digit',
              }),
            },
          )}
        </InlineBanner>
      )}
    </StyledBanners>
  );
};
