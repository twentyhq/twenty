import { useLingui } from '@lingui/react/macro';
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
      aria-label={t`Breadcrumb`}
      truncate="all"
      links={[...previousRecordLinks, { children: currentRecordTitle }]}
    />
  );
};
