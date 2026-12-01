import { i18n } from '../../shared/i18n';
import { type ProposalTargetRecords } from '../../types/ProposalTargetRecords';

export const formatTargetRecords = ({
  labels,
  totalCount,
}: Pick<ProposalTargetRecords, 'labels' | 'totalCount'>): string => {
  if (totalCount === 0) {
    return i18n._('No matching records');
  }

  if (labels.length === 0) {
    return i18n._('{totalCount} records', { totalCount });
  }

  const remainingCount = totalCount - labels.length;
  const names = labels.join(', ');

  return remainingCount > 0
    ? i18n._('{names} and {remainingCount} more', { names, remainingCount })
    : names;
};
