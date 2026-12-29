import { useLingui } from '@lingui/react/macro';
import { useId } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { Icon } from 'twenty-ui/icon/provider';

import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { useNavigateToRecordInHistory } from '@/object-record/record-show/hooks/useNavigateToRecordInHistory';
import { type ObjectRecordIdentifier } from '@/object-record/types/ObjectRecordIdentifier';
import { getRecordAvatarDataFromObjectRecordIdentifier } from '@/object-record/utils/getRecordAvatarDataFromObjectRecordIdentifier';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';

type SecondPaneRecordHistoryDropdownProps = {
  links: {
    href: string;
    historyOffsetFromCurrentEntry: number;
    label: string;
    recordIdentifier: ObjectRecordIdentifier | null;
  }[];
};

export const SecondPaneRecordHistoryDropdown = ({
  links,
}: SecondPaneRecordHistoryDropdownProps) => {
  const { t } = useLingui();
  const dropdownId = useId();
  const { closeDropdown } = useCloseDropdown();
  const navigateToRecordInHistory = useNavigateToRecordInHistory();
  const historyLabel = t`Navigation history`;

  return (
    <DropdownRoot type="menu" dropdownId={dropdownId}>
      <Dropdown.Trigger
        render={
          <LightIconButton
            emphasis="subtle"
            aria-label={historyLabel}
            tooltip={historyLabel}
          >
            <Icon name="IconDots" />
          </LightIconButton>
        }
      />
      <DropdownContent aria-label={historyLabel}>
        <Dropdown.Section scrollable>
          {links.map((link) => (
            <Dropdown.ActionItem
              key={link.historyOffsetFromCurrentEntry}
              render={<a href={link.href} />}
              aria-label={link.label}
              startIcon={
                isDefined(link.recordIdentifier) && (
                  <RecordAvatar
                    recordChipData={getRecordAvatarDataFromObjectRecordIdentifier(
                      link.recordIdentifier,
                    )}
                    size="md"
                  />
                )
              }
              onClick={(event) => {
                closeDropdown(dropdownId);
                navigateToRecordInHistory({
                  event,
                  historyOffsetFromCurrentEntry:
                    link.historyOffsetFromCurrentEntry,
                });
              }}
            >
              {link.label}
            </Dropdown.ActionItem>
          ))}
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
