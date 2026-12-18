import { useLingui } from '@lingui/react/macro';
import { type EmailDocumentMode } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconCode, IconTrash } from 'twenty-ui/icon';

type EmailBodyModeMenuSectionProps = {
  mode: EmailDocumentMode['type'];
  onSwitchToHtml: () => void;
  onDiscardHtml: () => void;
};

export const EmailBodyModeMenuSection = ({
  mode,
  onSwitchToHtml,
  onDiscardHtml,
}: EmailBodyModeMenuSectionProps) => {
  const { t } = useLingui();

  return (
    <Dropdown.Section>
      {mode === 'rich' ? (
        <Dropdown.ActionItem startIcon={<IconCode />} onClick={onSwitchToHtml}>
          {t`Switch to HTML`}
        </Dropdown.ActionItem>
      ) : (
        <Dropdown.ActionItem
          color="danger"
          startIcon={<IconTrash />}
          onClick={onDiscardHtml}
        >
          {t`Discard HTML and start over`}
        </Dropdown.ActionItem>
      )}
    </Dropdown.Section>
  );
};
