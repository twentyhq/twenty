import { type CalendarChannel } from '@/accounts/types/CalendarChannel';
import { UPDATE_CALENDAR_CHANNEL } from '@/settings/accounts/graphql/mutations/updateCalendarChannel';
import { useChannelVisibilityDescription } from '@/settings/accounts/hooks/useChannelVisibilityDescription';
import { useMutation } from '@apollo/client/react';
import { SettingsAccountsChannelSyncSection } from '@/settings/accounts/components/SettingsAccountsChannelSyncSection';
import { SettingsAccountsEventVisibilitySettingsCard } from '@/settings/accounts/components/SettingsAccountsCalendarVisibilitySettingsCard';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { styled } from '@linaria/react';
import { Section } from 'twenty-ui/components/layout';
import { IconEyeOff, IconUserPlus } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';
import { type CalendarChannelVisibility } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

const StyledDetailsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[6]};
`;

type SettingsAccountsCalendarChannelDetailsProps = {
  calendarChannel: Pick<
    CalendarChannel,
    | 'id'
    | 'visibility'
    | 'isContactAutoCreationEnabled'
    | 'excludePrivateEvents'
    | 'isSyncEnabled'
  >;
};

export const SettingsAccountsCalendarChannelDetails = ({
  calendarChannel,
}: SettingsAccountsCalendarChannelDetailsProps) => {
  const { t } = useLingui();
  const visibilityDescription = useChannelVisibilityDescription({
    channelKind: 'calendar',
  });
  const [updateMetadataChannel] = useMutation(UPDATE_CALENDAR_CHANNEL);

  const updateChannel = (update: Record<string, unknown>) => {
    updateMetadataChannel({
      variables: { input: { id: calendarChannel.id, update } },
    });
  };

  const handleVisibilityChange = (value: CalendarChannelVisibility) => {
    updateChannel({ visibility: value });
  };

  const handleContactAutoCreationToggle = (value: boolean) => {
    updateChannel({ isContactAutoCreationEnabled: value });
  };

  const handleIsPrivateEventExcludedToggle = (value: boolean) => {
    updateChannel({ excludePrivateEvents: value });
  };

  const handleIsSyncEnabledToggle = (value: boolean) => {
    updateChannel({ isSyncEnabled: value });
  };

  return (
    <StyledDetailsContainer>
      <SettingsAccountsChannelSyncSection
        sectionDescription={t`Pause or resume importing events from this account`}
        switchTitle={t`Sync calendar`}
        switchDescription={t`Import new events from this account`}
        isSyncEnabled={calendarChannel.isSyncEnabled}
        onIsSyncEnabledChange={handleIsSyncEnabledToggle}
      />
      <Section.Root>
        <Section.Header
          title={t`Event visibility`}
          description={visibilityDescription}
        />
        <SettingsAccountsEventVisibilitySettingsCard
          value={calendarChannel.visibility}
          onChange={handleVisibilityChange}
        />
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t`Contact auto-creation`}
          description={t`Automatically create contacts for people you've participated in an event with.`}
        />
        <Card.Root>
          <SettingsOptionCardContentSwitch
            Icon={IconUserPlus}
            title={t`Auto-creation`}
            description={t`Automatically create contacts for people.`}
            checked={calendarChannel.isContactAutoCreationEnabled}
            onChange={() => {
              handleContactAutoCreationToggle(
                !calendarChannel.isContactAutoCreationEnabled,
              );
            }}
          />
        </Card.Root>
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t`Options`}
          description={t`Configure what events should get synced`}
        />
        <Card.Root>
          <SettingsOptionCardContentSwitch
            Icon={IconEyeOff}
            title={t`Exclude private events`}
            description={t`Don't import events marked as private`}
            checked={calendarChannel.excludePrivateEvents}
            onChange={() =>
              handleIsPrivateEventExcludedToggle(
                !calendarChannel.excludePrivateEvents,
              )
            }
          />
        </Card.Root>
      </Section.Root>
    </StyledDetailsContainer>
  );
};
