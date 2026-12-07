import { GettingStartedKeepPlanButton } from '@/getting-started/components/GettingStartedKeepPlanButton';
import { GettingStartedPageContent } from '@/getting-started/components/GettingStartedPageContent';
import { GettingStartedSnoozeAndHideButtons } from '@/getting-started/components/GettingStartedSnoozeAndHideButtons';
import { useGettingStartedTrial } from '@/getting-started/hooks/useGettingStartedTrial';
import { useIsGettingStartedEnabled } from '@/getting-started/hooks/useIsGettingStartedEnabled';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import { useLingui } from '@lingui/react/macro';
import { Navigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { IconRocket } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';

export const GettingStartedPage = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const isGettingStartedEnabled = useIsGettingStartedEnabled();
  const { canKeepPlan } = useGettingStartedTrial();

  if (!isGettingStartedEnabled) {
    return <Navigate to={AppPath.Index} replace />;
  }

  return (
    <>
      <PageTitle title={t`Getting started`} />
      <PageCardLayout
        header={
          <PageCardHeader
            icon={<IconRocket size={theme.icon.size.md} />}
            title={t`Getting started`}
            actionButton={
              <>
                {canKeepPlan && <GettingStartedKeepPlanButton size="sm" />}
                <GettingStartedSnoozeAndHideButtons />
              </>
            }
          />
        }
      >
        <GettingStartedPageContent />
      </PageCardLayout>
    </>
  );
};
