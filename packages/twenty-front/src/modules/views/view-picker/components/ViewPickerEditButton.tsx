import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { ViewType } from '@/views/types/ViewType';
import { useCreateViewFromCurrentState } from '@/views/view-picker/hooks/useCreateViewFromCurrentState';
import { useDestroyViewFromCurrentState } from '@/views/view-picker/hooks/useDestroyViewFromCurrentState';
import { useGetAvailableFieldsToGroupRecordsBy } from '@/views/view-picker/hooks/useGetAvailableFieldsToGroupRecordsBy';
import { useViewPickerMode } from '@/views/view-picker/hooks/useViewPickerMode';
import { viewPickerViewsComponentSelector } from '@/views/view-picker/states/viewPickerViewsComponentSelector';
import { viewPickerIsPersistingComponentState } from '@/views/view-picker/states/viewPickerIsPersistingComponentState';
import { viewPickerMainGroupByFieldMetadataIdComponentState } from '@/views/view-picker/states/viewPickerMainGroupByFieldMetadataIdComponentState';
import { viewPickerTypeComponentState } from '@/views/view-picker/states/viewPickerTypeComponentState';
import { Button } from 'twenty-ui/primitives/input';
import { useLingui } from '@lingui/react/macro';

export const ViewPickerEditButton = () => {
  const { t } = useLingui();
  const { availableFieldsForGrouping, navigateToSelectSettings } =
    useGetAvailableFieldsToGroupRecordsBy();

  const { visibleViews } = useAtomComponentSelectorValue(
    viewPickerViewsComponentSelector,
  );
  const isLastView = visibleViews.length <= 1;

  const { viewPickerMode } = useViewPickerMode();
  const viewPickerType = useAtomComponentStateValue(
    viewPickerTypeComponentState,
  );
  const viewPickerIsPersisting = useAtomComponentStateValue(
    viewPickerIsPersistingComponentState,
  );
  const viewPickerMainGroupByFieldMetadataId = useAtomComponentStateValue(
    viewPickerMainGroupByFieldMetadataIdComponentState,
  );

  const { createViewFromCurrentState } = useCreateViewFromCurrentState();
  const { destroyViewFromCurrentState } = useDestroyViewFromCurrentState();

  if (viewPickerMode === 'edit') {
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
  }

  if (
    viewPickerType === ViewType.KANBAN &&
    availableFieldsForGrouping.length === 0
  ) {
    return (
      <Button
        onClick={navigateToSelectSettings}
        size="sm"
        fullWidth
        variant="solid"
        color="accent"
      >{t`Go to Settings`}</Button>
    );
  }

  if (
    viewPickerType === ViewType.TABLE ||
    viewPickerMainGroupByFieldMetadataId !== ''
  ) {
    return (
      <Button
        onClick={createViewFromCurrentState}
        fullWidth
        size="sm"
        disabled={
          viewPickerIsPersisting ||
          (viewPickerType === ViewType.KANBAN &&
            viewPickerMainGroupByFieldMetadataId === '')
        }
        variant="solid"
        color="accent"
      >{t`Create`}</Button>
    );
  }
};
