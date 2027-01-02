import { SettingsApplicationDetailRowsSection } from '~/pages/settings/applications/components/SettingsApplicationDetailRowsSection';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { Section } from 'twenty-ui/components/layout';
import { Button } from 'twenty-ui/primitives/input';
import { IconRestore, IconTimelineEvent } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { type FindManyTimelineActivityTypesQuery } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

type SettingsApplicationTimelineActivityTypeSettingsTabProps = {
  timelineActivityType: FindManyTimelineActivityTypesQuery['timelineActivityTypes'][number];
  canReset: boolean;
  disabled: boolean;
  onIsActiveChange: (isActive: boolean) => void;
  onReset: () => void;
};

export const SettingsApplicationTimelineActivityTypeSettingsTab = ({
  timelineActivityType,
  canReset,
  disabled,
  onIsActiveChange,
  onReset,
}: SettingsApplicationTimelineActivityTypeSettingsTabProps) => {
  const { t } = useLingui();
  return (
    <>
      <SettingsApplicationDetailRowsSection
        description={t`Configuration of this timeline activity type`}
        tableSectionTitle={t`Timeline activity type`}
        rows={[
          { label: t`Label`, value: timelineActivityType.label },
          {
            label: t`Name`,
            value: timelineActivityType.name,
            isMonospace: true,
          },
          {
            label: t`Event`,
            value: timelineActivityType.emit?.on ?? t`Not set`,
          },
          {
            label: t`Object`,
            value:
              timelineActivityType.emit?.objectUniversalIdentifier ??
              t`Not set`,
            isMonospace: true,
          },
          {
            label: t`Front component`,
            value:
              timelineActivityType.frontComponentUniversalIdentifier ??
              t`Not set`,
            isMonospace: true,
          },
          {
            label: t`Universal identifier`,
            value: timelineActivityType.universalIdentifier,
            isMonospace: true,
          },
        ]}
      />
      <Section.Root>
        <Section.Header
          title={t`Activity visibility`}
          description={t`Choose whether this activity type appears in record timelines`}
        />
        <Card.Root fullWidth>
          <SettingsOptionCardContentSwitch
            Icon={IconTimelineEvent}
            title={t`Active`}
            description={t`Show this activity type in record timelines`}
            checked={timelineActivityType.isActive}
            disabled={disabled}
            onChange={onIsActiveChange}
          />
        </Card.Root>
      </Section.Root>
      {canReset && (
        <Section.Root>
          <Section.Header
            title={t`Reset`}
            description={t`Restore the activity type settings defined by the application`}
          />
          <Button
            size="sm"
            startIcon={<IconRestore />}
            disabled={disabled}
            onClick={onReset}
            variant="outline"
          >{t`Reset to default`}</Button>
        </Section.Root>
      )}
    </>
  );
};
