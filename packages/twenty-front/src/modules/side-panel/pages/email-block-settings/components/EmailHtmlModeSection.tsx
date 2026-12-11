import { useLingui } from '@lingui/react/macro';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { IconCode, IconTrash } from 'twenty-ui/icon';

import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';

type EmailHtmlModeSectionProps =
  | { mode: 'rich'; onSwitchToHtml: () => void }
  | { mode: 'html'; onDiscardHtml: () => void };

export const EmailHtmlModeSection = (props: EmailHtmlModeSectionProps) => {
  const { t } = useLingui();

  return (
    <CommandMenuItemSectionGroup heading={t`HTML`}>
      {props.mode === 'rich' ? (
        <ListItemButton
          startIcon={
            <ListItemIconContainer>
              <IconCode size={16} />
            </ListItemIconContainer>
          }
          description={t`Write the whole email as HTML code`}
          onClick={props.onSwitchToHtml}
        >
          {t`Switch to HTML`}
        </ListItemButton>
      ) : (
        <ListItemButton
          color="danger"
          startIcon={
            <ListItemIconContainer>
              <IconTrash size={16} />
            </ListItemIconContainer>
          }
          onClick={props.onDiscardHtml}
        >
          {t`Discard HTML and start over`}
        </ListItemButton>
      )}
    </CommandMenuItemSectionGroup>
  );
};
