import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { isSoftDeleteFilterActiveComponentState } from '@/object-record/record-table/states/isSoftDeleteFilterActiveComponentState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useLingui } from '@lingui/react/macro';
import { FilterChip } from 'twenty-ui/components/input';
import { IconTrash, IconX } from 'twenty-ui/icon';

type SoftDeleteFilterChipProps = {
  recordFilter: RecordFilter;
  viewBarId: string;
};

export const SoftDeleteFilterChip = ({
  recordFilter,
  viewBarId,
}: SoftDeleteFilterChipProps) => {
  const { t } = useLingui();
  const setIsSoftDeleteFilterActive = useSetAtomComponentState(
    isSoftDeleteFilterActiveComponentState,
    viewBarId,
  );

  const { removeRecordFilter } = useRemoveRecordFilter();

  const handleRemoveClick = () => {
    removeRecordFilter({ recordFilterId: recordFilter.id });

    setIsSoftDeleteFilterActive(false);
  };

  const { label } = recordFilter;

  return (
    <FilterChip.Root aria-label={t`${label} filter`} color="danger">
      <FilterChip.Property startIcon={<IconTrash />} disabled>
        {label}
      </FilterChip.Property>
      <FilterChip.Action
        aria-label={t`Remove ${label} filter`}
        onClick={handleRemoveClick}
      >
        <IconX />
      </FilterChip.Action>
    </FilterChip.Root>
  );
};
