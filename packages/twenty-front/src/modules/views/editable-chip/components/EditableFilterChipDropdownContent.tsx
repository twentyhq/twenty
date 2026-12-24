import { ObjectFilterDropdownFilterInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownFilterInput';
import { getEditableChipDropdownId } from '@/views/editable-chip/utils/getEditableChipDropdownId';

type EditableFilterChipDropdownContentProps = {
  recordFilterId: string;
};

export const EditableFilterChipDropdownContent = ({
  recordFilterId,
}: EditableFilterChipDropdownContentProps) => {
  return (
    <ObjectFilterDropdownFilterInput
      filterDropdownId={getEditableChipDropdownId({ recordFilterId })}
      recordFilterId={recordFilterId}
    />
  );
};
