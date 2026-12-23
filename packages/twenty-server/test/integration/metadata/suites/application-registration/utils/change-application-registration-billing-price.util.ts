import { type DocumentNode } from 'graphql';
import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

import { type CreateApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/create-application-registration-billing-price.input';
import { type DeleteApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/delete-application-registration-billing-price.input';
import { type UpdateApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/update-application-registration-billing-price.input';
import { type ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';

type RegistrationBillingPrices = {
  id: string;
  billingPrices: ApplicationBillingPriceDTO[];
};

const REGISTRATION_BILLING_PRICES_FIELDS = `
  id
  billingPrices {
    universalIdentifier
    label
    type
    billingPeriod
    amountCents
    currency
    per
  }
`;

const requestBillingPriceMutation = async <TInput, TData>({
  query,
  input,
  expectToFail = false,
  token,
}: PerformMetadataQueryParams<TInput> & {
  query: DocumentNode;
}): CommonResponseBody<TData> => {
  const response = await makeMetadataApiRequest(
    { query, variables: { input } },
    token,
  );

  if (expectToFail) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage:
        'Changing an application registration billing price should have failed but did not',
    });
  }

  if (!expectToFail) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage:
        'Changing an application registration billing price has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};

export const createApplicationRegistrationBillingPrice = (
  params: PerformMetadataQueryParams<CreateApplicationRegistrationBillingPriceInput>,
) =>
  requestBillingPriceMutation<
    CreateApplicationRegistrationBillingPriceInput,
    { createApplicationRegistrationBillingPrice: RegistrationBillingPrices }
  >({
    ...params,
    query: gql`
      mutation CreateApplicationRegistrationBillingPrice(
        $input: CreateApplicationRegistrationBillingPriceInput!
      ) {
        createApplicationRegistrationBillingPrice(input: $input) {
          ${REGISTRATION_BILLING_PRICES_FIELDS}
        }
      }
    `,
  });

export const updateApplicationRegistrationBillingPrice = (
  params: PerformMetadataQueryParams<UpdateApplicationRegistrationBillingPriceInput>,
) =>
  requestBillingPriceMutation<
    UpdateApplicationRegistrationBillingPriceInput,
    { updateApplicationRegistrationBillingPrice: RegistrationBillingPrices }
  >({
    ...params,
    query: gql`
      mutation UpdateApplicationRegistrationBillingPrice(
        $input: UpdateApplicationRegistrationBillingPriceInput!
      ) {
        updateApplicationRegistrationBillingPrice(input: $input) {
          ${REGISTRATION_BILLING_PRICES_FIELDS}
        }
      }
    `,
  });

export const deleteApplicationRegistrationBillingPrice = (
  params: PerformMetadataQueryParams<DeleteApplicationRegistrationBillingPriceInput>,
) =>
  requestBillingPriceMutation<
    DeleteApplicationRegistrationBillingPriceInput,
    { deleteApplicationRegistrationBillingPrice: RegistrationBillingPrices }
  >({
    ...params,
    query: gql`
      mutation DeleteApplicationRegistrationBillingPrice(
        $input: DeleteApplicationRegistrationBillingPriceInput!
      ) {
        deleteApplicationRegistrationBillingPrice(input: $input) {
          ${REGISTRATION_BILLING_PRICES_FIELDS}
        }
      }
    `,
  });
