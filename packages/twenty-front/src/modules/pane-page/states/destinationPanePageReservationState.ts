import { type DestinationPanePageReservation } from '@/pane-page/types/DestinationPanePageReservation';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const destinationPanePageReservationState =
  createAtomState<DestinationPanePageReservation | null>({
    key: 'pane-page/destinationPanePageReservationState',
    defaultValue: null,
  });
