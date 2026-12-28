import request, { type Response } from 'supertest';
import { isDefined } from 'twenty-shared/utils';

const SMALL_CHAIN_LEVELS = 12;
const LARGE_CHAIN_LEVELS = 20;
const SAMPLES_PER_CHAIN = 5;
const MAXIMUM_COST_RATIO = 10;

const client = request(`http://localhost:${APP_PORT}`);

type FragmentChainRequest = {
  path: string;
  token?: string;
  typeName: string;
  leafSelection: string;
  buildSpreads?: (fragmentSpread: string) => string;
  buildOperation: (rootFragmentSpread: string) => string;
};

const buildFragmentChainQuery = ({
  levels,
  typeName,
  leafSelection,
  buildSpreads = (spread) => `${spread} ${spread}`,
  buildOperation,
}: Omit<FragmentChainRequest, 'path' | 'token'> & { levels: number }) => {
  const fragmentDefinitions = Array.from({ length: levels }, (_, index) =>
    index === levels - 1
      ? `fragment Fragment${index} on ${typeName} { ${leafSelection} }`
      : `fragment Fragment${index} on ${typeName} { ${buildSpreads(`...Fragment${index + 1}`)} }`,
  ).join('\n');

  return `${fragmentDefinitions}\n${buildOperation('...Fragment0')}`;
};

const buildAliasedFields = (length: number) =>
  Array.from({ length }, (_, index) => `alias${index}: id`).join(' ');

const sendFragmentChain = async ({
  path,
  token,
  levels,
  ...chain
}: FragmentChainRequest & { levels: number }) => {
  const pendingRequest = client.post(path);

  if (isDefined(token)) {
    pendingRequest.set('Authorization', `Bearer ${token}`);
  }

  const query = buildFragmentChainQuery({ ...chain, levels });
  const startedAt = process.hrtime.bigint();
  const response = await pendingRequest.send({ query });
  const durationInMs = Number(process.hrtime.bigint() - startedAt) / 1e6;

  return { response, durationInMs };
};

const measureFragmentChain = async (
  chainRequest: FragmentChainRequest & { levels: number },
) => {
  const durationsInMs: number[] = [];
  let lastResponse: Response | undefined;

  for (let sample = 0; sample < SAMPLES_PER_CHAIN; sample++) {
    const { response, durationInMs } = await sendFragmentChain(chainRequest);

    durationsInMs.push(durationInMs);
    lastResponse = response;
  }

  return {
    response: lastResponse,
    durationInMs: Math.min(...durationsInMs),
  };
};

const expectChainRejectedOrBounded = async (
  chainRequest: FragmentChainRequest,
) => {
  await sendFragmentChain({ ...chainRequest, levels: SMALL_CHAIN_LEVELS });

  const smallChain = await measureFragmentChain({
    ...chainRequest,
    levels: SMALL_CHAIN_LEVELS,
  });
  const largeChain = await measureFragmentChain({
    ...chainRequest,
    levels: LARGE_CHAIN_LEVELS,
  });

  const largeChainErrorMessages = (largeChain.response?.body.errors ?? []).map(
    ({ message }: { message: string }) => message,
  );

  expect(
    largeChainErrorMessages.filter(
      (message: string) => !message.startsWith('Query too complex'),
    ),
  ).toEqual([]);
  expect(largeChain.durationInMs / smallChain.durationInMs).toBeLessThan(
    MAXIMUM_COST_RATIO,
  );
};

describe('Query Complexity - Fragment chain cost', () => {
  describe('chain on the root type selecting only __typename', () => {
    const rootTypenameChain = {
      typeName: 'Query',
      leafSelection: '__typename',
      buildOperation: (spread: string) => `query { ${spread} }`,
    };

    it.each(['/metadata', '/admin-panel'])(
      'should reject or answer in bounded time on %s without a token',
      async (path) => {
        await expectChainRejectedOrBounded({ ...rootTypenameChain, path });
      },
    );

    it('should reject or answer in bounded time on /graphql for a signed-in user', async () => {
      await expectChainRejectedOrBounded({
        ...rootTypenameChain,
        path: '/graphql',
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });
    });
  });

  describe('chain inside a record query', () => {
    it.each([
      {
        title: 'connection selecting only __typename',
        typeName: 'CompanyConnection',
        leafSelection: '__typename',
        buildOperation: (spread: string) =>
          `query { companies(first: 1) { ${spread} } }`,
      },
      {
        title: 'node selecting __typename and a field',
        typeName: 'Company',
        leafSelection: '__typename id',
        buildOperation: (spread: string) =>
          `query { companies(first: 1) { edges { node { ${spread} } } } }`,
      },
    ])(
      'should reject or answer in bounded time on /graphql for a $title',
      async ({ typeName, leafSelection, buildOperation }) => {
        await expectChainRejectedOrBounded({
          path: '/graphql',
          token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
          typeName,
          leafSelection,
          buildOperation,
        });
      },
    );
  });

  describe('chain inside a resolver that reads its own selection', () => {
    it('should reject or answer in bounded time on /metadata for a signed-in user', async () => {
      const frontComponentsResponse = await client
        .post('/metadata')
        .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
        .send({ query: 'query { frontComponents { id } }' });
      const frontComponentId =
        frontComponentsResponse.body.data.frontComponents[0].id;

      await expectChainRejectedOrBounded({
        path: '/metadata',
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        typeName: 'FrontComponent',
        leafSelection: '__typename',
        buildOperation: (spread) =>
          `query { frontComponent(id: "${frontComponentId}") { ${spread} } }`,
      });
    });
  });

  describe('chain spread under aliased fields', () => {
    it.each([
      { path: '/graphql', typeName: 'Company', fieldName: 'accountOwner' },
      { path: '/graphql', typeName: 'Company', fieldName: '__typename' },
      {
        path: '/metadata',
        typeName: 'FrontComponent',
        fieldName: 'applicationTokenPair',
      },
    ])(
      'should reject or answer in bounded time on $path for aliased $fieldName',
      async ({ path, typeName, fieldName }) => {
        await expectChainRejectedOrBounded({
          path,
          token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
          typeName,
          leafSelection: 'id',
          buildSpreads: (spread) =>
            `first: ${fieldName} { ${spread} } second: ${fieldName} { ${spread} }`,
          buildOperation: (spread) =>
            path === '/graphql'
              ? `query { companies(first: 1) { edges { node { ${spread} } } } }`
              : `query { frontComponent(id: "20202020-0000-4000-8000-000000000000") { ${spread} } }`,
        });
      },
    );
  });

  describe('record queries on /graphql', () => {
    const sendRecordQuery = (query: string) =>
      client
        .post('/graphql')
        .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
        .send({ query });

    it.each([
      ['itself', 'fragment First on Company { id ...First }'],
      [
        'another fragment',
        'fragment First on Company { id ...Second } fragment Second on Company { name ...First }',
      ],
      [
        'a nested field',
        'fragment First on Company { id accountOwner { ...First } }',
      ],
    ])(
      'should reject a fragment cycle through %s',
      async (_, fragmentDefinitions) => {
        const response = await sendRecordQuery(
          `${fragmentDefinitions} query { companies(first: 1) { edges { node { ...First } } } }`,
        );

        expect(response.body.errors).toHaveLength(1);
        expect(response.body.errors[0].message).toBe(
          'Query too complex - Fragment cycle detected: "First"',
        );
        expect(response.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
      },
    );

    it('should return the same data for a fragment spread twice as for plain fields', async () => {
      const plainResponse = await sendRecordQuery(
        'query { companies(first: 3) { edges { node { id name accountOwner { id } } } } }',
      );
      const fragmentResponse = await sendRecordQuery(`
        fragment CompanyFields on Company { id name accountOwner { id } }
        query { companies(first: 3) { edges { node { ...CompanyFields ...CompanyFields } } } }
      `);

      expect(plainResponse.body.errors).toBeUndefined();
      expect(plainResponse.body.data.companies.edges).toHaveLength(3);
      expect(fragmentResponse.body).toEqual(plainResponse.body);
    });

    it.each([
      ['alone', ''],
      [
        'next to an unused fragment',
        `fragment Unused on Company { ${buildAliasedFields(1001)} }`,
      ],
    ])(
      'should reject fragments adding more fields than the limit %s',
      async (_, unusedDefinition) => {
        const aliasedFields = buildAliasedFields(1001);

        const response = await sendRecordQuery(`
        fragment CompanyFields on Company { ${aliasedFields} }
        ${unusedDefinition}
        query { companies(first: 1) { edges { node { ...CompanyFields ...CompanyFields ...CompanyFields } } } }
      `);

        expect(response.body.errors).toHaveLength(1);
        expect(response.body.errors[0].message).toContain(
          'Query too complex - Too many fields requested',
        );
        expect(response.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
      },
    );

    it.each([
      [
        'plain fields',
        (fields: string) =>
          `query { companies(first: 1) { edges { node { ${fields} } } } }`,
      ],
      [
        'a fragment spread once',
        (fields: string) =>
          `fragment CompanyFields on Company { ${fields} } query { companies(first: 1) { edges { node { ...CompanyFields } } } }`,
      ],
      [
        'plain fields next to a small reused fragment',
        (fields: string) =>
          `fragment OwnerFields on WorkspaceMember { id } query { companies(first: 1) { edges { node { ${fields} first: accountOwner { ...OwnerFields } second: accountOwner { ...OwnerFields } } } } }`,
      ],
    ])(
      'should still answer a query writing more fields than the limit as %s',
      async (_, buildQuery) => {
        const aliasedFields = buildAliasedFields(2001);

        const response = await sendRecordQuery(buildQuery(aliasedFields));

        expect(response.body.errors).toBeUndefined();
        expect(response.body.data.companies.edges).toHaveLength(1);
      },
    );

    it('should only count the fields of the executed operation', async () => {
      const aliasedFields = buildAliasedFields(1001);
      const otherOperations = Array.from(
        { length: 5 },
        (_, index) =>
          `query Other${index} { companies(first: 1) { edges { node { ...CompanyFields } } } }`,
      ).join(' ');

      const response = await client
        .post('/graphql')
        .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
        .send({
          query: `fragment CompanyFields on Company { ${aliasedFields} } ${otherOperations}`,
          operationName: 'Other0',
        });

      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.companies.edges).toHaveLength(1);
    });
  });
});
