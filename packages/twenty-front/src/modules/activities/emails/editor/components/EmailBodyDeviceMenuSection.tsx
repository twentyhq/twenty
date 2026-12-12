import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconDeviceDesktop, IconDeviceMobile } from 'twenty-ui/icon';

import { type EmailPreviewDevice } from '@/activities/emails/types/EmailPreviewDevice';

type EmailBodyDeviceMenuSectionProps = {
  device: EmailPreviewDevice;
  onDeviceChange: (device: EmailPreviewDevice) => void;
};

export const EmailBodyDeviceMenuSection = ({
  device,
  onDeviceChange,
}: EmailBodyDeviceMenuSectionProps) => {
  const { t } = useLingui();

  return (
    <Dropdown.SelectionGroup
      value={device}
      onValueChange={(value) => {
        if (value === 'desktop' || value === 'mobile') {
          onDeviceChange(value);
        }
      }}
    >
      <Dropdown.Section label={t`Preview on`}>
        <Dropdown.OptionItem value="desktop" startIcon={<IconDeviceDesktop />}>
          {t`Desktop`}
        </Dropdown.OptionItem>
        <Dropdown.OptionItem value="mobile" startIcon={<IconDeviceMobile />}>
          {t`Mobile`}
        </Dropdown.OptionItem>
      </Dropdown.Section>
    </Dropdown.SelectionGroup>
  );
};
