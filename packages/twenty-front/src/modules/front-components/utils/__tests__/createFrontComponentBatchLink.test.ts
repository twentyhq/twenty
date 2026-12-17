import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client';
import { of, throwError } from 'rxjs';
import { v4 } from 'uuid';

import { type ResolvedFrontComponent } from '@/front-components/types/ResolvedFrontComponent';
import { createFrontComponentBatchLink } from '@/front-components/utils/createFrontComponentBatchLink';
import {
  FindFrontComponentApplicationCapabilitiesDocument,
  FindOneFrontComponentDocument,
} from '~/generated-metadata/graphql';

const first: ResolvedFrontComponent = {
  __typename: 'FrontComponent',
  id: v4(),
  name: 'Widget',
  applicationId: v4(),
  applicationName: 'App',
  applicationFunctionsBaseUrl: null,
  applicationGrantedCapabilities: ['microphone'],
  applicationGrantedIframeMediaPermissions: [],
  builtComponentChecksum: 'checksum',
  isHeadless: false,
  usesSdkClient: true,
  frontComponentSharedDependenciesChecksum: null,
  applicationVariables: { theme: 'dark' },
};
const last = { ...first, id: v4(), applicationGrantedCapabilities: [] };

const setup = (
  respond: (
    variables: ApolloLink.Operation['variables'],
  ) => ApolloLink.Result | Error,
) => {
  const request = jest.fn(respond);
  const transport = new ApolloLink(({ variables }) => {
    const result = request(variables);

    return result instanceof Error ? throwError(() => result) : of(result);
  });
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: createFrontComponentBatchLink().concat(transport),
  });
  const load = (id: string, sessionGeneration = 'session') =>
    client.query({
      query: FindOneFrontComponentDocument,
      variables: { id },
      context: { sessionGeneration },
    });

  return { client, request, load };
};

describe('createFrontComponentBatchLink', () => {
  it('batches distinct IDs, retaining missing entries and the single-ID media cache', async () => {
    const missing = v4();
    const { client, request, load } = setup(() => ({
      data: { frontComponentsByIds: [first, null, last] },
    }));
    const ids = [first.id, missing, last.id, first.id];
    const results = await Promise.all(ids.map((id) => load(id)));

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith({ ids: [first.id, missing, last.id] });
    expect(results.map(({ data }) => data?.frontComponent)).toEqual([
      first,
      null,
      last,
      first,
    ]);
    expect(
      client.readQuery({
        query: FindFrontComponentApplicationCapabilitiesDocument,
        variables: { id: first.id },
      })?.frontComponent?.applicationGrantedCapabilities,
    ).toEqual(['microphone']);
  });

  it('keeps malformed IDs and separate sessions out of a batch', async () => {
    const { request, load } = setup(({ id }) => ({
      data: { frontComponent: { ...first, id } },
    }));

    await Promise.all([
      load(first.id),
      load('invalid'),
      load(last.id, 'next-session'),
    ]);

    expect(request).toHaveBeenCalledTimes(3);
    expect(request).toHaveBeenCalledWith({ id: 'invalid' });
  });

  it('isolates retries even if one transport fails after a partial response', async () => {
    const { load } = setup(({ id, ids }) => {
      if (ids) {
        return {
          data: { frontComponentsByIds: [first, null] },
          errors: [{ message: 'Unavailable' }],
        };
      }

      return id === first.id
        ? { data: { frontComponent: first } }
        : new Error('Offline');
    });

    await Promise.all([
      expect(load(first.id)).resolves.toMatchObject({
        data: { frontComponent: first },
      }),
      expect(load(last.id)).rejects.toThrow('Offline'),
    ]);
  });

  it('does not retry a rejected session for every component', async () => {
    const { request, load } = setup(() => ({
      data: null,
      errors: [{ message: 'Unauthenticated' }],
    }));

    await Promise.all(
      [first, last].map(({ id }) =>
        expect(load(id)).rejects.toThrow('Unauthenticated'),
      ),
    );
    expect(request).toHaveBeenCalledTimes(1);
  });
});
