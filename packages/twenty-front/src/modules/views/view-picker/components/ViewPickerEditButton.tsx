import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useDestroyViewFromCurrentState } from '@/views/view-picker/hooks/useDestroyViewFromCurrentState';
import { useViewPickerVisibleViews } from '@/views/view-picker/hooks/useViewPickerVisibleViews';
import { viewPickerIsPersistingComponentState } from '@/views/view-picker/states/viewPickerIsPersistingComponentState';
import { Button } from 'twenty-ui/primitives/input';
import { useLingui } from '@lingui/react/macro';

export const ViewPickerEditButton = () => {
  const { t } = useLingui();
  const { visibleViews } = useViewPickerVisibleViews();

  const isLastView = visibleViews.length <= 1;

  const viewPickerIsPersisting = useAtomComponentStateValue(
    viewPickerIsPersistingComponentState,
  );
  const { destroyViewFromCurrentState } = useDestroyViewFromCurrentState();

  return (
    <Button
      onClick={destroyViewFromCurrentState}
      fullWidth
      size="sm"
      disabled={viewPickerIsPersisting || isLastView}
      variant="outline"
      color="danger"
    >{t`Delete`}</Button>
  );
};
