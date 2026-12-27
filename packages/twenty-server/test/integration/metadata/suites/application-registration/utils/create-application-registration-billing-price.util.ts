import { createApplicationRegistrationBillingPriceQueryFactory } from 'test/integration/metadata/suites/application-registration/utils/create-application-registration-billing-price-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

import { type CreateApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/create-application-registration-billing-price.input';
import { type ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';

export const createApplicationRegistrationBillingPrice = async ({
  input,
  expectToFail = false,
  token,
}: PerformMetadataQueryParams<CreateApplicationRegistrationBillingPriceInput>): CommonResponseBody<{
  createApplicationRegistrationBillingPrice: {
    id: string;
    billingPrices: ApplicationBillingPriceDTO[];
  };
}> => {
  const response = await makeMetadataApiRequest(
    createApplicationRegistrationBillingPriceQueryFactory({ input }),
    token,
  );

  if (expectToFail) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage:
        'Creating an application registration billing price should have failed but did not',
    });
  }

  if (!expectToFail) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage:
        'Creating an application registration billing price has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
