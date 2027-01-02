import { SettingsApplicationContentItemPageLayout } from '~/pages/settings/applications/components/SettingsApplicationContentItemPageLayout';
import {
  type SettingsApplicationDetailRow,
  SettingsApplicationDetailRowsSection,
} from '~/pages/settings/applications/components/SettingsApplicationDetailRowsSection';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { type ReactNode } from 'react';
import { useLingui } from '@lingui/react/macro';

type SettingsLayoutDetailScaffoldProps = {
  applicationId: string;
  applicationName: string | undefined;
  entityName: string;
  entityTypeLabel: string;
  categoryLabel: string;
  detailRows: SettingsApplicationDetailRow[];
  isLoading: boolean;
  children?: ReactNode;
};

export const SettingsLayoutDetailScaffold = ({
  applicationId,
  applicationName,
  entityName,
  entityTypeLabel,
  categoryLabel,
  detailRows,
  isLoading,
  children,
}: SettingsLayoutDetailScaffoldProps) => {
  const { t } = useLingui();

  return (
    <SettingsApplicationContentItemPageLayout
      applicationId={applicationId}
      applicationName={applicationName}
      categoryLabel={categoryLabel}
      title={entityName}
      itemName={entityName}
    >
      {isLoading ? (
        <SettingsSectionSkeletonLoader />
      ) : (
        <>
          <SettingsApplicationDetailRowsSection
            description={t`Read-only ${entityTypeLabel} definition shipped by this app`}
            rows={detailRows}
          />
          {children}
        </>
      )}
    </SettingsApplicationContentItemPageLayout>
  );
};
