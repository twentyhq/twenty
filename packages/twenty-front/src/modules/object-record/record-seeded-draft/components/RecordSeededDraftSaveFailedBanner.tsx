import { useLingui } from '@lingui/react/macro';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { IconAlertTriangle } from 'twenty-ui/icon';

type RecordSeededDraftSaveFailedBannerProps = {
  onRetry: () => void;
};

export const RecordSeededDraftSaveFailedBanner = ({
  onRetry,
}: RecordSeededDraftSaveFailedBannerProps) => {
  const { t } = useLingui();

  return (
    <InlineBanner
      status="warning"
      layout="compact"
      icon={<IconAlertTriangle aria-hidden="true" />}
      action={
        <InlineBanner.Action onClick={onRetry}>{t`Retry`}</InlineBanner.Action>
      }
    >
      {t`Your latest changes are not saved yet. Retrying automatically.`}
    </InlineBanner>
  );
};
