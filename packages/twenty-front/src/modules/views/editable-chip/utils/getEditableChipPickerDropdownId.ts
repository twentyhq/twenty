import { getEditableChipDropdownId } from '@/views/editable-chip/utils/getEditableChipDropdownId';

export const getEditableChipPickerDropdownId = ({
  recordFilterId,
}: {
  recordFilterId: string;
}) => `${getEditableChipDropdownId({ recordFilterId })}-picker`;
