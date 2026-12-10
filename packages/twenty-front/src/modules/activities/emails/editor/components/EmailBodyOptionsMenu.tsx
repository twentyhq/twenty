import { useLingui } from '@lingui/react/macro';
import { useId } from 'react';
import { type EmailDocumentMode } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconCode, IconDotsVertical, IconTrash } from 'twenty-ui/icon';

import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';

type EmailBodyOptionsMenuProps = {
  mode: EmailDocumentMode['type'];
  onSwitchToHtml: () => void;
  onDiscardHtml: () => void;
};

export const EmailBodyOptionsMenu = ({
  mode,
  onSwitchToHtml,
  onDiscardHtml,
}: EmailBodyOptionsMenuProps) => {
  const { t } = useLingui();
  const instanceId = useId();

  return (
    <DropdownRoot dropdownId={`email-body-options-${instanceId}`} type="menu">
      <Dropdown.Trigger
        render={
          <LightIconButton
            aria-label={t`Email body options`}
            emphasis="subtle"
            size="sm"
          >
            <IconDotsVertical />
          </LightIconButton>
        }
      />
      <DropdownContent align="end">
        <Dropdown.Section>
          {mode === 'rich' ? (
            <Dropdown.ActionItem
              startIcon={<IconCode />}
              onClick={onSwitchToHtml}
            >{t`Switch to HTML`}</Dropdown.ActionItem>
          ) : (
            <Dropdown.ActionItem
              color="danger"
              startIcon={<IconTrash />}
              onClick={onDiscardHtml}
            >{t`Discard HTML and start over`}</Dropdown.ActionItem>
          )}
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
