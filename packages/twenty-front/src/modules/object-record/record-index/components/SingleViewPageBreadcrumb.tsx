import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { Link } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconPencil } from 'twenty-ui/icon';
import { Icon } from 'twenty-ui/icon/provider';
import { Breadcrumb } from 'twenty-ui/primitives/navigation';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { useGetViewCapabilities } from '@/views/hooks/useGetViewCapabilities';
import { useOpenViewSettings } from '@/views/view-settings/hooks/useOpenViewSettings';

const StyledView = styled.span`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

type SingleViewPageBreadcrumbProps = {
  objectLabel: string;
};

export const SingleViewPageBreadcrumb = ({
  objectLabel,
}: SingleViewPageBreadcrumbProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { objectNamePlural } = useRecordIndexContextOrThrow();
  const { currentView } = useGetCurrentViewOnly();
  const { getViewCapabilities } = useGetViewCapabilities();
  const { openViewSettings } = useOpenViewSettings();

  if (!isDefined(currentView)) {
    return null;
  }

  return (
    <>
      <Breadcrumb
        aria-label={t`Breadcrumb`}
        links={[
          {
            children: objectLabel,
            render: (
              <Link
                to={getAppPath(AppPath.RecordIndexPage, { objectNamePlural })}
              />
            ),
          },
          {
            children: (
              <StyledView>
                <Icon name={currentView.icon} size={theme.icon.size.md} />
                <OverflowingTextWithTooltip text={currentView.name} />
              </StyledView>
            ),
          },
        ]}
      />
      {getViewCapabilities(currentView).canEdit && (
        <LightIconButton
          size="sm"
          emphasis="subtle"
          aria-label={t`Edit view`}
          onClick={() => openViewSettings(currentView.id)}
        >
          <IconPencil />
        </LightIconButton>
      )}
    </>
  );
};
