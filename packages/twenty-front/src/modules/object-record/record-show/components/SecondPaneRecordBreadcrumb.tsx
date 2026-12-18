import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { useNavigate } from 'react-router-dom';
import { isNonEmptyArray } from 'twenty-shared/utils';
import {
  Breadcrumb,
  type BreadcrumbItem,
} from 'twenty-ui/primitives/navigation';

import { ObjectRecordShowPageBreadcrumb } from '@/object-record/record-show/components/ObjectRecordShowPageBreadcrumb';
import { RecordShowPageHeaderRecordTitle } from '@/object-record/record-show/components/RecordShowPageHeaderRecordTitle';
import { secondPaneRecordBreadcrumbsSelector } from '@/object-record/record-show/states/secondPaneRecordBreadcrumbsSelector';
import { getChipLabel } from '@/ui/field/display/utils/getChipLabel';
import { isNavigationModifierPressed } from '@/ui/navigation/utils/isNavigationModifierPressed';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const PREVIOUS_RECORD_LINKS_MAX_WIDTH = '50cqi';

const StyledBreadcrumbNavigation = styled.nav`
  contain-intrinsic-inline-size: 100vw;
  container-type: inline-size;
  width: 100%;
`;

const StyledPreviousRecordLink = styled.a<{ previousRecordCount: number }>`
  max-inline-size: calc(
    ${PREVIOUS_RECORD_LINKS_MAX_WIDTH} /
      ${({ previousRecordCount }) => previousRecordCount}
  );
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

  const previousRecordLinks = secondPaneRecordBreadcrumbs.map<BreadcrumbItem>(
    ({ href, historyDelta, recordName }) => ({
      href,
      children: getChipLabel(recordName).text,
      render: (
        <StyledPreviousRecordLink
          previousRecordCount={secondPaneRecordBreadcrumbs.length}
        />
      ),
      onClick: (event) => {
        if (isNavigationModifierPressed(event)) {
          return;
        }

        event.preventDefault();
        void navigate(historyDelta);
      },
    }),
  );

  const currentRecordTitle = (
    <RecordShowPageHeaderRecordTitle
      objectNameSingular={objectNameSingular}
      objectRecordId={objectRecordId}
    />
  );

  return (
    <Breadcrumb
      render={<StyledBreadcrumbNavigation />}
      aria-label={t`Breadcrumb`}
      links={[...previousRecordLinks, { children: currentRecordTitle }]}
    />
  );
};
