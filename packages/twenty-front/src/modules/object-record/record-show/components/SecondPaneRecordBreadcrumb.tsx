import { css } from '@linaria/core';
import { useLingui } from '@lingui/react/macro';
import { type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { isNonEmptyArray } from 'twenty-shared/utils';
import {
  Breadcrumb,
  type BreadcrumbItem,
} from 'twenty-ui/primitives/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

import { ObjectRecordShowPageBreadcrumb } from '@/object-record/record-show/components/ObjectRecordShowPageBreadcrumb';
import { RecordShowPageHeaderRecordTitle } from '@/object-record/record-show/components/RecordShowPageHeaderRecordTitle';
import { SecondPaneRecordHistoryDropdown } from '@/object-record/record-show/components/SecondPaneRecordHistoryDropdown';
import { secondPaneRecordBreadcrumbsSelector } from '@/object-record/record-show/states/secondPaneRecordBreadcrumbsSelector';
import { getChipLabel } from '@/ui/field/display/utils/getChipLabel';
import { isNavigationModifierPressed } from '@/ui/navigation/utils/isNavigationModifierPressed';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const currentRecordClassName = css`
  margin-inline-start: calc(-1 * ${themeCssVariables.spacing[1]} - 1px);
`;

type SecondPaneRecordBreadcrumbProps = {
  objectNameSingular: string;
  objectRecordId: string;
};

export const SecondPaneRecordBreadcrumb = ({
  objectNameSingular,
  objectRecordId,
}: SecondPaneRecordBreadcrumbProps) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const secondPaneRecordBreadcrumbs = useAtomStateValue(
    secondPaneRecordBreadcrumbsSelector,
  );

  if (!isNonEmptyArray(secondPaneRecordBreadcrumbs)) {
    return (
      <ObjectRecordShowPageBreadcrumb
        objectNameSingular={objectNameSingular}
        objectRecordId={objectRecordId}
      />
    );
  }

  const [firstLink, ...hiddenLinks] = secondPaneRecordBreadcrumbs.map(
    ({ href, historyDelta, recordName }) => ({
      href,
      historyDelta,
      label: getChipLabel(recordName).text,
      onClick: (event: MouseEvent) => {
        if (isNavigationModifierPressed(event)) {
          return;
        }

        event.preventDefault();
        void navigate(historyDelta);
      },
    }),
  );

  const links: BreadcrumbItem[] = [
    {
      href: firstLink.href,
      children: firstLink.label,
      onClick: firstLink.onClick,
    },
  ];

  if (isNonEmptyArray(hiddenLinks)) {
    links.push({
      children: <SecondPaneRecordHistoryDropdown links={hiddenLinks} />,
    });
  }

  links.push({
    className: currentRecordClassName,
    children: (
      <RecordShowPageHeaderRecordTitle
        objectNameSingular={objectNameSingular}
        objectRecordId={objectRecordId}
      />
    ),
  });

  return <Breadcrumb aria-label={t`Breadcrumb`} truncate="all" links={links} />;
};
