import { useLingui } from '@lingui/react/macro';
import { SegmentedControl } from 'twenty-ui/components/input';
import { IconDeviceDesktop, IconDeviceMobile, IconEdit } from 'twenty-ui/icon';

import { campaignEmailPreviewDeviceState } from '@/activities/emails/states/campaignEmailPreviewDeviceState';
import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { SidePanelGroupFormContainer } from '@/side-panel/components/SidePanelGroupFormContainer';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';

type EmailView = 'edit' | 'desktop' | 'mobile';

export const EmailViewSection = () => {
  const { t } = useLingui();
  const [campaignEmailPreviewDevice, setCampaignEmailPreviewDevice] =
    useAtomState(campaignEmailPreviewDeviceState);

  return (
    <CommandMenuItemSectionGroup heading={t`View`}>
      <SidePanelGroupFormContainer>
        <SegmentedControl<EmailView>
          aria-label={t`View`}
          value={campaignEmailPreviewDevice ?? 'edit'}
          onValueChange={(view) =>
            setCampaignEmailPreviewDevice(view === 'edit' ? null : view)
          }
          options={[
            { value: 'edit', label: t`Edit`, startIcon: <IconEdit /> },
            {
              value: 'desktop',
              label: t`Desktop`,
              startIcon: <IconDeviceDesktop />,
            },
            {
              value: 'mobile',
              label: t`Mobile`,
              startIcon: <IconDeviceMobile />,
            },
          ]}
        />
      </SidePanelGroupFormContainer>
    </CommandMenuItemSectionGroup>
  );
};
