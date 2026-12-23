import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { Breadcrumb } from 'twenty-ui/primitives/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

import { ObjectRecordShowPageBreadcrumb } from '@/object-record/record-show/components/ObjectRecordShowPageBreadcrumb';
import { RecordShowPageHeaderRecordTitle } from '@/object-record/record-show/components/RecordShowPageHeaderRecordTitle';
import { useSecondPaneRecordBreadcrumbLinks } from '@/object-record/record-show/hooks/useSecondPaneRecordBreadcrumbLinks';

const StyledCurrentRecord = styled.div`
  margin-inline-start: calc(-1 * ${themeCssVariables.spacing[1]});
`;

type SecondPaneRecordBreadcrumbProps = {
  objectNameSingular: string;
  objectRecordId: string;
  title?: ReactNode;
};

export const SecondPaneRecordBreadcrumb = ({
  objectNameSingular,
  objectRecordId,
  title,
}: SecondPaneRecordBreadcrumbProps) => {
  const { t } = useLingui();
  const links = useSecondPaneRecordBreadcrumbLinks({
    render: <StyledCurrentRecord />,
    children: title ?? (
      <RecordShowPageHeaderRecordTitle
        objectNameSingular={objectNameSingular}
        objectRecordId={objectRecordId}
      />
    ),
  });

  if (!isNonEmptyArray(links)) {
    return (
      <ObjectRecordShowPageBreadcrumb
        objectNameSingular={objectNameSingular}
        objectRecordId={objectRecordId}
        title={title}
      />
    );
  }

  return <Breadcrumb aria-label={t`Breadcrumb`} truncate="all" links={links} />;
};
