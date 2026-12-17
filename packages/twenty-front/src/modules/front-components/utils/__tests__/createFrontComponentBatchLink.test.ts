import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client';
import { of } from 'rxjs';

import { type ResolvedFrontComponent } from '@/front-components/types/ResolvedFrontComponent';
import { createFrontComponentBatchLink } from '@/front-components/utils/createFrontComponentBatchLink';
import {
  FindFrontComponentApplicationCapabilitiesDocument,
  FindOneFrontComponentDocument,
} from '~/generated-metadata/graphql';

const FIRST_ID = '20202020-0000-4000-8000-000000000001';
const LAST_ID = '20202020-0000-4000-8000-000000000002';
const MISSING_ID = '20202020-0000-4000-8000-000000000003';

const buildFrontComponent = (id: string): ResolvedFrontComponent => ({
  __typename: 'FrontComponent',
  id,
  name: id,
  applicationId: 'application',
  applicationName: 'App',
  applicationFunctionsBaseUrl: null,
  applicationGrantedCapabilities: ['microphone'],
  applicationGrantedIframeMediaPermissions: [],
  builtComponentChecksum: 'checksum',
  isHeadless: false,
  usesSdkClient: true,
  frontComponentSharedDependenciesChecksum: null,
  applicationVariables: { theme: 'dark' },
});

const setup = (
  respond: (operation: ApolloLink.Operation) => ApolloLink.Result,
) => {
  const requests = jest.fn((operation: ApolloLink.Operation) =>
    of(respond(operation)),
  );
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: ApolloLink.from([
      createFrontComponentBatchLink(),
      new ApolloLink(requests),
    ]),
  });
  const load = (id: string, sessionGeneration = 'session') =>
    client.query({
      query: FindOneFrontComponentDocument,
      variables: { id },
      context: { sessionGeneration },
      fetchPolicy: 'network-only',
    });

  return { client, requests, load };
};

describe('createFrontComponentBatchLink', () => {
  it('batches distinct IDs and keeps missing items and cached media grants separate', async () => {
    const first = buildFrontComponent(FIRST_ID);
    const last = buildFrontComponent(LAST_ID);
    const { client, requests, load } = setup(() => ({
      data: { frontComponentsByIds: [first, null, last] },
    }));

    const results = await Promise.all([
      load(FIRST_ID),
      load(MISSING_ID),
      load(LAST_ID),
      load(FIRST_ID),
    ]);

    expect(requests).toHaveBeenCalledTimes(1);
    expect(requests.mock.calls[0][0]).toMatchObject({
      operationName: 'FindFrontComponentsByIds',
      variables: { ids: [FIRST_ID, MISSING_ID, LAST_ID] },
    });
    expect(results.map(({ data }) => data?.frontComponent)).toEqual([
      first,
      null,
      last,
      first,
    ]);
    expect(
      client.readQuery({
        query: FindFrontComponentApplicationCapabilitiesDocument,
        variables: { id: LAST_ID },
      })?.frontComponent?.applicationGrantedCapabilities,
    ).toEqual(['microphone']);
  });

  it('keeps requests from different sessions separate', async () => {
    const { requests, load } = setup(({ variables }) => ({
      data: { frontComponent: buildFrontComponent(variables.id) },
    }));

    await Promise.all([load(FIRST_ID), load(LAST_ID, 'next-session')]);

    expect(
      requests.mock.calls.map(([operation]) => operation.operationName),
    ).toEqual(['FindOneFrontComponent', 'FindOneFrontComponent']);
  });

  it('isolates a partial failure even when the error has no item path', async () => {
    const first = buildFrontComponent(FIRST_ID);
    const errors = [{ message: 'Could not load variables' }];
    const { load } = setup(({ variables }) => {
      if (variables.ids) {
        return { data: { frontComponentsByIds: [first, null] }, errors };
      }

      return variables.id === FIRST_ID
        ? { data: { frontComponent: first } }
        : { errors };
    });

    const [success, failure] = await Promise.allSettled([
      load(FIRST_ID),
      load(LAST_ID),
    ]);

    expect(success).toMatchObject({
      status: 'fulfilled',
      value: { data: { frontComponent: first } },
    });
    expect(failure).toMatchObject({
      status: 'rejected',
      reason: { message: errors[0].message },
    });
  });

  it('keeps malformed IDs out of the batch', async () => {
    const { requests, load } = setup(({ variables }) =>
      variables.ids
        ? {
            data: {
              frontComponentsByIds: [
                buildFrontComponent(FIRST_ID),
                buildFrontComponent(LAST_ID),
              ],
            },
          }
        : { errors: [{ message: 'Invalid UUID' }] },
    );

    const results = await Promise.allSettled([
      load(FIRST_ID),
      load('invalid'),
      load(LAST_ID),
    ]);

    expect(results.map(({ status }) => status)).toEqual([
      'fulfilled',
      'rejected',
      'fulfilled',
    ]);
    expect(
      requests.mock.calls.map(([operation]) => operation.variables),
    ).toContainEqual({ ids: [FIRST_ID, LAST_ID] });
  });

  it('does not retry a rejected session for every component', async () => {
    const { requests, load } = setup(() => ({
      data: null,
      errors: [{ message: 'Unauthenticated' }],
    }));

    const results = await Promise.allSettled([load(FIRST_ID), load(LAST_ID)]);

    expect(results.map(({ status }) => status)).toEqual([
      'rejected',
      'rejected',
    ]);
    expect(requests).toHaveBeenCalledTimes(1);
  });
});
