import { useQuery } from '@apollo/client/react';
import { Navigate, useParams } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';

import { billingState } from '@/client-config/states/billingState';
import { APPLICATION_REGISTRATION_CONFIG_TAB_ID } from '@/settings/application-registrations/constants/ApplicationRegistrationConfigTabId';
import { SettingsSkeletonLoader } from '@/settings/components/SettingsSkeletonLoader';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { FindOneApplicationRegistrationDocument } from '~/generated-metadata/graphql';
import { SettingsApplicationRegistrationPriceForm } from '@/settings/applications/components/SettingsApplicationRegistrationPriceForm';

export const SettingsApplicationRegistrationPrice = () => {
  const { applicationRegistrationId = '', priceUniversalIdentifier } =
    useParams<{
      applicationRegistrationId: string;
      priceUniversalIdentifier: string;
    }>();

  const isBillingEnabled =
    useAtomStateValue(billingState)?.isBillingEnabled ?? false;

  const { data, loading } = useQuery(FindOneApplicationRegistrationDocument, {
    variables: { id: applicationRegistrationId },
    skip: !applicationRegistrationId,
  });

  const registration = data?.findOneApplicationRegistration;

  if (loading) {
    return <SettingsSkeletonLoader shouldShowContentSkeleton={false} />;
  }

  if (!isDefined(registration)) {
    return null;
  }

  const billingPrices = registration.billingPrices ?? [];
  const billingPrice = billingPrices.find(
    ({ universalIdentifier }) =>
      universalIdentifier === priceUniversalIdentifier,
  );

  // A deleted price lands here too: the mutation result removes it from the cached registration.
  if (
    !isBillingEnabled ||
    (isDefined(priceUniversalIdentifier) && !isDefined(billingPrice))
  ) {
    return (
      <Navigate
        to={getSettingsPath(
          SettingsPath.ApplicationRegistrationDetail,
          { applicationRegistrationId },
          undefined,
          APPLICATION_REGISTRATION_CONFIG_TAB_ID,
        )}
        replace
      />
    );
  }

  return (
    <SettingsApplicationRegistrationPriceForm
      applicationRegistrationId={applicationRegistrationId}
      applicationRegistrationName={registration.name}
      billingPrices={billingPrices}
      billingPrice={billingPrice}
    />
  );
};
