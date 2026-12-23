import { deleteApplicationRegistrationBillingPriceQueryFactory } from 'test/integration/metadata/suites/application-registration/utils/delete-application-registration-billing-price-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

import { type DeleteApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/delete-application-registration-billing-price.input';
import { type ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';

export const deleteApplicationRegistrationBillingPrice = async ({
  input,
  expectToFail = false,
  token,
}: PerformMetadataQueryParams<DeleteApplicationRegistrationBillingPriceInput>): CommonResponseBody<{
  deleteApplicationRegistrationBillingPrice: {
    id: string;
    billingPrices: ApplicationBillingPriceDTO[];
  };
}> => {
  const response = await makeMetadataApiRequest(
    deleteApplicationRegistrationBillingPriceQueryFactory({ input }),
    token,
  );

  if (expectToFail) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage:
        'Deleting an application registration billing price should have failed but did not',
    });
  }

  if (!expectToFail) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage:
        'Deleting an application registration billing price has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};
