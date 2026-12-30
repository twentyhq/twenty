import { useLingui } from '@lingui/react/macro';
import { useId } from 'react';
import { Dropdown, ListItemButton } from 'twenty-ui/components/navigation';
import { IconChevronRight, IconUserPlus } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';

import { RecordSharingAccessLevelOptions } from '@/object-record/record-sharing/components/RecordSharingAccessLevelOptions';
import { RECORD_SHARING_ACCESS_MENU_SIDE_OFFSET_IN_PX } from '@/object-record/record-sharing/constants/RecordSharingAccessMenuSideOffsetInPx';
import { type SharingAccessLevels } from '@/object-record/record-sharing/types/SharingAccessLevels';
import { getSharingAccessLevelLabel } from '@/object-record/record-sharing/utils/getSharingAccessLevelLabel';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';

type RecordSharingInvitationAccessPickerProps<TAccessLevel extends string> = {
  accessLevels: SharingAccessLevels<TAccessLevel>;
  value: TAccessLevel;
  hasEveryoneRecipient: boolean;
  disabled: boolean;
  onChange: (value: TAccessLevel) => void;
};

export const RecordSharingInvitationAccessPicker = <
  TAccessLevel extends string,
>({
  accessLevels,
  value,
  hasEveryoneRecipient,
  disabled,
  onChange,
}: RecordSharingInvitationAccessPickerProps<TAccessLevel>) => {
  const { t } = useLingui();
  const theme = useTheme();
  const dropdownId = useId();
  const accessLevelLabel = getSharingAccessLevelLabel({ accessLevels, value });

  return (
    <DropdownRoot dropdownId={dropdownId} type="menu">
      <Dropdown.Trigger
        disabled={disabled}
        aria-label={t`Invite as ${accessLevelLabel}`}
        render={
          <ListItemButton
            startIcon={
              <ListItemIconContainer>
                <IconUserPlus
                  size={theme.icon.size.md}
                  stroke={theme.icon.stroke.sm}
                />
              </ListItemIconContainer>
            }
            description={accessLevelLabel}
            descriptionPlacement="end"
            endIcon={<IconChevronRight />}
          >
            {t`Invite as`}
          </ListItemButton>
        }
      />
      <DropdownContent
        aria-label={t`Invitation access`}
        align="end"
        sideOffset={RECORD_SHARING_ACCESS_MENU_SIDE_OFFSET_IN_PX}
        width={GenericDropdownContentWidth.Narrow}
      >
        <RecordSharingAccessLevelOptions
          options={accessLevels.options.filter(
            (option) =>
              !hasEveryoneRecipient ||
              option.value === accessLevels.everyoneValue,
          )}
          value={value}
          onChange={onChange}
        />
      </DropdownContent>
    </DropdownRoot>
  );
};
