import { DEFAULT_ADVANCED_FILTER_DROPDOWN_SIDE_OFFSET } from '@/object-record/advanced-filter/constants/DefaultAdvancedFilterDropdownSideOffset';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useLingui } from '@lingui/react/macro';
import { IconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconDotsVertical, IconTrash } from 'twenty-ui/icon';

type AdvancedFilterRuleOptionsDropdownProps = {
  dropdownId: string;
  onRemove: () => void;
};

export const AdvancedFilterRuleOptionsDropdown = ({
  dropdownId,
  onRemove,
}: AdvancedFilterRuleOptionsDropdownProps) => {
  const { t } = useLingui();

  return (
    <DropdownRoot dropdownId={dropdownId} type="menu">
      <Dropdown.Trigger
        render={
          <IconButton
            aria-label={t`Record filter rule options`}
            variant="ghost"
          >
            <IconDotsVertical />
          </IconButton>
        }
      />
      <DropdownContent
        sideOffset={DEFAULT_ADVANCED_FILTER_DROPDOWN_SIDE_OFFSET}
      >
        <Dropdown.Section>
          <Dropdown.ActionItem
            onClick={onRemove}
            startIcon={<IconTrash />}
            color="danger"
          >
            {t`Remove rule`}
          </Dropdown.ActionItem>
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
