import { useLingui } from '@lingui/react/macro';
import type React from 'react';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconChevronExpand } from 'twenty-ui/icon';

type NavigationMenuItemFolderChevronButtonProps = {
  isOpen: boolean;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

export const NavigationMenuItemFolderChevronButton = ({
  isOpen,
  onClick,
}: NavigationMenuItemFolderChevronButtonProps) => {
  const { t } = useLingui();

  return (
    <LightIconButton
      size="xs"
      emphasis="subtle"
      aria-label={isOpen ? t`Collapse folder` : t`Expand folder`}
      onClick={onClick}
      aria-expanded={isOpen}
    >
      <IconChevronExpand isExpanded={isOpen} variant="disclosure" />
    </LightIconButton>
  );
};
