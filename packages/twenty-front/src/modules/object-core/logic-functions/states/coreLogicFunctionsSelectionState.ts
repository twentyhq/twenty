import { EMPTY_CORE_OBJECTS_SELECTION } from '@/object-core/constants/EmptyCoreObjectsSelection';
import { type CoreObjectsSelection } from '@/object-core/types/CoreObjectsSelection';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const coreLogicFunctionsSelectionState =
  createAtomState<CoreObjectsSelection>({
    key: 'coreLogicFunctionsSelectionState',
    defaultValue: EMPTY_CORE_OBJECTS_SELECTION,
  });
