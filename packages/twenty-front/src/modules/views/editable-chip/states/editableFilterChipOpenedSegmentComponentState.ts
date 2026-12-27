import { type RecordFilterChipSegment } from '@/object-record/record-filter/types/RecordFilterChipSegment';
import { DropdownComponentInstanceContext } from '@/ui/layout/dropdown/contexts/DropdownComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const editableFilterChipOpenedSegmentComponentState =
  createAtomComponentState<Exclude<RecordFilterChipSegment, 'value'>>({
    key: 'editableFilterChipOpenedSegmentComponentState',
    defaultValue: 'field',
    componentInstanceContext: DropdownComponentInstanceContext,
  });
