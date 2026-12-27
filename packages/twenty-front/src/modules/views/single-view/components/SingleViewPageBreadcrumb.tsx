import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { Icon } from 'twenty-ui/icon/provider';
import { Breadcrumb } from 'twenty-ui/primitives/navigation';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { getBreadcrumbItems } from '@/ui/navigation/bread-crumb/utils/getBreadcrumbItems';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';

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

  if (!isDefined(currentView)) {
    return null;
  }

  return (
    <Breadcrumb
      aria-label={t`Breadcrumb`}
      links={getBreadcrumbItems([
        {
          children: objectLabel,
          href: getAppPath(AppPath.RecordIndexPage, { objectNamePlural }),
        },
        {
          children: (
            <StyledView>
              <Icon name={currentView.icon} size={theme.icon.size.md} />
              <OverflowingTextWithTooltip text={currentView.name} />
            </StyledView>
          ),
        },
      ])}
    />
  );
};
