import { useCommandMenuItemDisplay } from '@/command-menu-item/display/hooks/useCommandMenuItemDisplay';
import { type CommandMenuItemDefinition } from '@/command-menu-item/types/CommandMenuItemDefinition';
import { isNonEmptyString } from '@sniptt/guards';
import { IconButton } from 'twenty-ui/components/input';
import { Button } from 'twenty-ui/primitives/input';

type RecordListRowPinnedCommandButtonProps = {
  commandMenuItem: CommandMenuItemDefinition;
  isLabelDisplayed: boolean;
};

export const RecordListRowPinnedCommandButton = ({
  commandMenuItem,
  isLabelDisplayed,
}: RecordListRowPinnedCommandButtonProps) => {
  const { Icon, label, shortLabel, handleClick, disabled } =
    useCommandMenuItemDisplay(commandMenuItem);

  if (isLabelDisplayed && isNonEmptyString(shortLabel)) {
    return (
      <Button
        size="sm"
        variant="outline"
        color="neutral"
        startIcon={<Icon />}
        aria-label={label}
        disabled={disabled}
        onClick={handleClick}
      >
        {shortLabel}
      </Button>
    );
  }

  return (
    <IconButton
      size="sm"
      variant="outline"
      color="neutral"
      aria-label={label}
      disabled={disabled}
      onClick={handleClick}
    >
      <Icon />
    </IconButton>
  );
};
