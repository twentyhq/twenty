import { isNonEmptyArray } from 'twenty-shared/utils';
import { type BreadcrumbItem } from 'twenty-ui/primitives/navigation';

import { SecondPaneRecordHistoryDropdown } from '@/object-record/record-show/components/SecondPaneRecordHistoryDropdown';
import { useNavigateToRecordInHistory } from '@/object-record/record-show/hooks/useNavigateToRecordInHistory';
import { secondPaneRecordBreadcrumbsSelector } from '@/object-record/record-show/states/secondPaneRecordBreadcrumbsSelector';
import { getChipLabel } from '@/ui/field/display/utils/getChipLabel';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useSecondPaneRecordBreadcrumbLinks = (
  currentRecord: BreadcrumbItem,
): BreadcrumbItem[] => {
  const navigateToRecordInHistory = useNavigateToRecordInHistory();
  const secondPaneRecordBreadcrumbs = useAtomStateValue(
    secondPaneRecordBreadcrumbsSelector,
  );

  if (!isNonEmptyArray(secondPaneRecordBreadcrumbs)) {
    return [];
  }

  const [firstRecord, ...hiddenLinks] = secondPaneRecordBreadcrumbs.map(
    ({ href, historyOffsetFromCurrentEntry, recordName }) => ({
      href,
      historyOffsetFromCurrentEntry,
      label: getChipLabel(recordName).text,
    }),
  );

  const firstLink: BreadcrumbItem = {
    href: firstRecord.href,
    children: firstRecord.label,
    onClick: (event) =>
      navigateToRecordInHistory({
        event,
        historyOffsetFromCurrentEntry:
          firstRecord.historyOffsetFromCurrentEntry,
      }),
  };

  if (!isNonEmptyArray(hiddenLinks)) {
    return [firstLink, currentRecord];
  }

  return [
    firstLink,
    { children: <SecondPaneRecordHistoryDropdown links={hiddenLinks} /> },
    currentRecord,
  ];
};
