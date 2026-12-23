import { isDefined } from 'twenty-shared/utils';

import {
  ApplicationRegistrationException,
  ApplicationRegistrationExceptionCode,
} from 'src/engine/core-modules/application/application-registration/application-registration.exception';
import { type ApplicationBillingPricePlanTermsInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-price-plan-terms.input';

export const assertApplicationBillingPricePlanOverridesOrThrow = ({
  planOverrides,
  sellablePlanKeys,
}: {
  planOverrides: Pick<ApplicationBillingPricePlanTermsInput, 'planKey'>[];
  sellablePlanKeys: string[];
}): void => {
  const planKeys: string[] = planOverrides.map(({ planKey }) => planKey);

  const unsoldPlanKey = planKeys.find(
    (planKey) => !sellablePlanKeys.includes(planKey),
  );

  if (isDefined(unsoldPlanKey)) {
    throw new ApplicationRegistrationException(
      `Plan ${unsoldPlanKey} is not sold on this server`,
      ApplicationRegistrationExceptionCode.INVALID_INPUT,
    );
  }

  if (new Set(planKeys).size !== planKeys.length) {
    throw new ApplicationRegistrationException(
      'A billing price holds at most one set of terms per plan',
      ApplicationRegistrationExceptionCode.INVALID_INPUT,
    );
  }

  const missingPlanKey = sellablePlanKeys.find(
    (planKey) => !planKeys.includes(planKey),
  );

  if (isDefined(missingPlanKey)) {
    throw new ApplicationRegistrationException(
      `A billing price set per plan needs terms for plan ${missingPlanKey}`,
      ApplicationRegistrationExceptionCode.INVALID_INPUT,
    );
  }
};
