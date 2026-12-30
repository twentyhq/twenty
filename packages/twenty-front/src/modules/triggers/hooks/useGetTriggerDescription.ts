import { useLingui } from '@lingui/react/macro';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { TimeFormat } from '@/localization/constants/TimeFormat';
import { useDateTimeFormat } from '@/localization/hooks/useDateTimeFormat';
import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useAppEvents } from '@/triggers/hooks/useAppEvents';
import { type Trigger } from '@/triggers/types/Trigger';
import { describeCronExpression } from '~/utils/cron-to-human/describeCronExpression';

export const useGetTriggerDescription = () => {
  const { t } = useLingui();
  const { timeFormat } = useDateTimeFormat();
  const dateLocale = useAtomStateValue(dateLocaleState);
  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const { appEvents } = useAppEvents();

  const getTriggerDetails = ({ settings }: Pick<Trigger, 'settings'>) => {
    if (settings.__typename === 'TriggerCronSettings') {
      try {
        return describeCronExpression(
          settings.pattern,
          { use24HourTimeFormat: timeFormat === TimeFormat.HOUR_24 },
          dateLocale.localeCatalog,
        );
      } catch {
        return settings.pattern;
      }
    }

    if (settings.__typename === 'TriggerAppEventSettings') {
      return (
        appEvents.find(
          ({ universalIdentifier }) =>
            universalIdentifier === settings.eventUniversalIdentifier,
        )?.label ?? t`An event emitted by its app`
      );
    }

    if (settings.__typename === 'TriggerRouteSettings') {
      return `${settings.httpMethods.join(', ')} ${settings.path ?? ''}`;
    }

    if (!isDefined(settings.objectMetadataId)) {
      return t`All objects`;
    }

    const objectMetadataItem = objectMetadataItems.find(
      ({ id }) => id === settings.objectMetadataId,
    );

    if (!isDefined(objectMetadataItem)) {
      return t`An object that no longer exists`;
    }

    const objectLabel = objectMetadataItem.labelPlural;
    const fieldLabels = objectMetadataItem.fields
      .filter(({ id }) => settings.watchedFieldMetadataIds?.includes(id))
      .map(({ label }) => label);

    return isNonEmptyArray(fieldLabels)
      ? `${objectLabel} · ${fieldLabels.join(', ')}`
      : objectLabel;
  };

  const getTriggerDescription = (
    trigger: Pick<Trigger, 'settings' | 'isActive'>,
  ) => {
    const details = getTriggerDetails(trigger);

    return trigger.isActive ? details : t`${details} · Paused`;
  };

  return { getTriggerDescription };
};
