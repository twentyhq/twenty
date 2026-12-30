import { useLingui } from '@lingui/react/macro';
import { Navigate, useParams } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';

import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SETTINGS_DATA_MODEL_PAGE } from '@/settings/data-model/constants/SettingsDataModelPage';
import { SETTINGS_DATA_MODEL_TAB_IDS } from '@/settings/data-model/constants/SettingsDataModelTabIds';
import { SettingsEventTypeListenersSection } from '@/settings/data-model/event-types/components/SettingsEventTypeListenersSection';
import { SettingsEventTypePropertiesSection } from '@/settings/data-model/event-types/components/SettingsEventTypePropertiesSection';
import { useEventTypes } from '@/event-types/hooks/useEventTypes';

export const SettingsEventTypeDetail = () => {
  const { t } = useLingui();
  const { eventUniversalIdentifier } = useParams();
  const { eventTypes, error } = useEventTypes();

  const eventType = eventTypes.find(
    ({ universalIdentifier }) =>
      universalIdentifier === eventUniversalIdentifier,
  );

  if (!isDefined(eventType)) {
    return isDefined(error) ? (
      <Navigate
        to={getSettingsPath(
          SettingsPath.Objects,
          undefined,
          undefined,
          SETTINGS_DATA_MODEL_TAB_IDS.EVENT_TYPES,
        )}
        replace
      />
    ) : null;
  }

  return (
    <SettingsPageLayout
      title={eventType.label}
      links={[
        {
          children: t`Workspace`,
          href: getSettingsPath(SettingsPath.General),
        },
        {
          children: t(SETTINGS_DATA_MODEL_PAGE.label),
          href: getSettingsPath(SettingsPath.Objects),
        },
        {
          children: t`Event types`,
          href: getSettingsPath(
            SettingsPath.Objects,
            undefined,
            undefined,
            SETTINGS_DATA_MODEL_TAB_IDS.EVENT_TYPES,
          ),
        },
        { children: eventType.label },
      ]}
    >
      <SettingsPageContainer>
        <SettingsEventTypePropertiesSection eventType={eventType} />
        {eventType.supportsTriggers && (
          <SettingsEventTypeListenersSection eventType={eventType} />
        )}
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
