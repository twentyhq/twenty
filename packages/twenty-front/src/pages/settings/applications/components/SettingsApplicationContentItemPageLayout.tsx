import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';

import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';

type SettingsApplicationContentItemPageLayoutProps = {
  applicationId: string;
  applicationName: string | undefined;
  categoryLabel: string;
  title: string;
  itemName: string | undefined;
  secondaryBar?: ReactNode;
  children: ReactNode;
};

export const SettingsApplicationContentItemPageLayout = ({
  applicationId,
  applicationName,
  categoryLabel,
  title,
  itemName,
  secondaryBar,
  children,
}: SettingsApplicationContentItemPageLayoutProps) => {
  const { t } = useLingui();
  const applicationContentHref = getSettingsPath(
    SettingsPath.ApplicationDetail,
    { applicationId },
    undefined,
    'content',
  );

  return (
    <SettingsPageLayout
      title={title}
      section="workspace"
      links={[
        {
          children: t`Applications`,
          href: getSettingsPath(SettingsPath.Applications),
        },
        { children: applicationName ?? '', href: applicationContentHref },
        { children: categoryLabel, href: applicationContentHref },
        { children: itemName ?? '' },
      ]}
      secondaryBar={secondaryBar}
    >
      <SettingsPageContainer>{children}</SettingsPageContainer>
    </SettingsPageLayout>
  );
};
