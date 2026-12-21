import { useLingui } from '@lingui/react/macro';
import { findById, isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconCopyPlus, IconPencil, IconTrash } from 'twenty-ui/icon';

import { useChangeView } from '@/views/hooks/useChangeView';
import { useGetViewCapabilities } from '@/views/hooks/useGetViewCapabilities';
import { useViewPickerVisibleViews } from '@/views/view-picker/hooks/useViewPickerVisibleViews';
import { useDeleteView } from '@/views/view-settings/hooks/useDeleteView';
import { useDuplicateView } from '@/views/view-settings/hooks/useDuplicateView';
import { useOpenViewSettings } from '@/views/view-settings/hooks/useOpenViewSettings';

type ViewPillMenuContentProps = {
  viewId: string;
};

export const ViewPillMenuContent = ({ viewId }: ViewPillMenuContentProps) => {
  const { t } = useLingui();
  const { visibleViews } = useViewPickerVisibleViews();
  const { getViewCapabilities } = useGetViewCapabilities();
  const { changeView } = useChangeView();
  const { openViewSettings } = useOpenViewSettings();
  const { duplicateView } = useDuplicateView({ changeView });
  const { deleteView } = useDeleteView({ changeView });

  const view = visibleViews.find(findById(viewId));

  if (!isDefined(view)) {
    return null;
  }

  const { canEdit, canDelete } = getViewCapabilities(view);

  return (
    <Dropdown.Section>
      {canEdit && (
        <Dropdown.ActionItem
          startIcon={<IconPencil />}
          onClick={() => openViewSettings(viewId)}
        >
          {t`Edit view`}
        </Dropdown.ActionItem>
      )}
      <Dropdown.ActionItem
        startIcon={<IconCopyPlus />}
        onClick={() => duplicateView(viewId)}
      >
        {t`Duplicate view`}
      </Dropdown.ActionItem>
      {canDelete && visibleViews.length > 1 && (
        <Dropdown.ActionItem
          startIcon={<IconTrash />}
          color="danger"
          onClick={() => deleteView(viewId)}
        >
          {t`Delete view`}
        </Dropdown.ActionItem>
      )}
    </Dropdown.Section>
  );
};
