import { useLingui } from '@lingui/react/macro';
import { type MouseEventHandler, useId } from 'react';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { Icon } from 'twenty-ui/icon/provider';

import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';

type SecondPaneRecordHistoryDropdownProps = {
  links: {
    href: string;
    historyDelta: number;
    label: string;
    onClick: MouseEventHandler;
  }[];
};

export const SecondPaneRecordHistoryDropdown = ({
  links,
}: SecondPaneRecordHistoryDropdownProps) => {
  const { t } = useLingui();
  const dropdownId = useId();
  const { closeDropdown } = useCloseDropdown();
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
          {links.map(({ href, historyDelta, label, onClick }) => (
            <Dropdown.ActionItem
              key={historyDelta}
              render={<a href={href} />}
              onClick={(event) => {
                closeDropdown(dropdownId);
                onClick(event);
              }}
            >
              {label}
            </Dropdown.ActionItem>
          ))}
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
