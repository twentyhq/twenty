import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

describe('billingPlans query', () => {
  it('returns the billing plans', async () => {
    const response = await makeMetadataApiRequest({
      query: gql`
        query BillingPlans {
          billingPlans {
            planKey
            isSellable
          }
        }
      `,
    });

    expect(response.body.errors).toBeUndefined();
    expect(Array.isArray(response.body.data.billingPlans)).toBe(true);
  });
});
