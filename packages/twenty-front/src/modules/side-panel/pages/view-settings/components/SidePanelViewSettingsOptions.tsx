import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconCopyPlus, IconDotsVertical, IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useGetViewCapabilities } from '@/views/hooks/useGetViewCapabilities';
import { type View } from '@/views/types/View';
import { useViewPickerVisibleViews } from '@/views/view-picker/hooks/useViewPickerVisibleViews';
import { useDeleteView } from '@/views/view-settings/hooks/useDeleteView';
import { useDuplicateView } from '@/views/view-settings/hooks/useDuplicateView';

type SidePanelViewSettingsOptionsProps = {
  view: View;
  changeView: (viewId: string) => void;
};

export const SidePanelViewSettingsOptions = ({
  view,
  changeView,
}: SidePanelViewSettingsOptionsProps) => {
  const { t } = useLingui();
  const { visibleViews } = useViewPickerVisibleViews();
  const { getViewCapabilities } = useGetViewCapabilities();
  const { duplicateView } = useDuplicateView({ changeView });
  const { deleteView } = useDeleteView({ changeView });

  return (
    <DropdownRoot dropdownId={`view-settings-options-${view.id}`} type="menu">
      <Dropdown.Trigger
        render={
          <Button size="sm" startIcon={<IconDotsVertical />}>
            {t`Options`}
          </Button>
        }
      />
      <DropdownContent side="top" align="end">
        <Dropdown.Section>
          <Dropdown.ActionItem
            startIcon={<IconCopyPlus />}
            onClick={() => duplicateView(view.id)}
          >
            {t`Duplicate view`}
          </Dropdown.ActionItem>
          {getViewCapabilities(view).canDelete && visibleViews.length > 1 && (
            <Dropdown.ActionItem
              startIcon={<IconTrash />}
              color="danger"
              onClick={() => deleteView(view.id)}
            >
              {t`Delete view`}
            </Dropdown.ActionItem>
          )}
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
