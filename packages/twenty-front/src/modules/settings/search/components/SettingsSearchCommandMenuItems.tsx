import { useLingui } from '@lingui/react/macro';
import { useNavigate } from 'react-router-dom';

import { useCloseCommandMenu } from '@/command-menu-item/hooks/useCloseCommandMenu';
import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

type SettingsSearchCommandMenuItemsProps = {
  entries: SettingsSearchEntry[];
};

export const SettingsSearchCommandMenuItems = ({
  entries,
}: SettingsSearchCommandMenuItemsProps) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const { closeCommandMenu } = useCloseCommandMenu();

  return (
    <>
      {entries.map((entry) => {
        const handleClick = () => {
          closeCommandMenu();
          navigate(entry.link);
        };

        return (
          <SelectableListItem
            key={entry.id}
            itemId={entry.id}
            onEnter={handleClick}
          >
            <CommandMenuItem
              id={entry.id}
              label={entry.label}
              description={[t`Settings`, ...entry.breadcrumb].join(' / ')}
              Icon={entry.Icon}
              onClick={handleClick}
            />
          </SelectableListItem>
        );
      })}
    </>
  );
};
