import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';
import {
  IconCode,
  IconEye,
  IconLayoutColumns,
  IconPencil,
} from 'twenty-ui/icon';

import { type EmailBodyView } from '@/activities/emails/types/EmailBodyView';

type EmailBodyViewMenuSectionProps = {
  view: EmailBodyView;
  onViewChange: (view: EmailBodyView) => void;
  editView: 'code' | 'rich';
  isWideLayout: boolean;
};

export const EmailBodyViewMenuSection = ({
  view,
  onViewChange,
  editView,
  isWideLayout,
}: EmailBodyViewMenuSectionProps) => {
  const { t } = useLingui();

  return (
    <Dropdown.SelectionGroup
      value={view}
      onValueChange={(value) => {
        if (value === 'edit' || value === 'split' || value === 'preview') {
          onViewChange(value);
        }
      }}
    >
      <Dropdown.Section label={t`View`}>
        <Dropdown.OptionItem
          value="edit"
          startIcon={editView === 'code' ? <IconCode /> : <IconPencil />}
        >
          {editView === 'code' ? t`Code` : t`Edit`}
        </Dropdown.OptionItem>
        {isWideLayout && (
          <Dropdown.OptionItem value="split" startIcon={<IconLayoutColumns />}>
            {t`Side by side`}
          </Dropdown.OptionItem>
        )}
        <Dropdown.OptionItem value="preview" startIcon={<IconEye />}>
          {t`Preview`}
        </Dropdown.OptionItem>
      </Dropdown.Section>
    </Dropdown.SelectionGroup>
  );
};
