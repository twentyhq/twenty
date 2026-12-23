/* @license Enterprise */

import { type BillingApplicationTrialEntity } from 'src/engine/core-modules/billing/application-trials/entities/billing-application-trial.entity';
import { type DeclaredApplicationPrice } from 'src/engine/core-modules/billing/utils/collect-declared-application-prices.util';

export const omitDeclaredApplicationPricesInTrial = ({
  declaredPrices,
  runningTrials,
}: {
  declaredPrices: DeclaredApplicationPrice[];
  runningTrials: Pick<
    BillingApplicationTrialEntity,
    'applicationUniversalIdentifier' | 'applicationPriceUniversalIdentifier'
  >[];
}): DeclaredApplicationPrice[] =>
  declaredPrices.filter(
    ({ applicationUniversalIdentifier, price }) =>
      !runningTrials.some(
        (runningTrial) =>
          runningTrial.applicationUniversalIdentifier ===
            applicationUniversalIdentifier &&
          runningTrial.applicationPriceUniversalIdentifier ===
            price.universalIdentifier,
      ),
  );
