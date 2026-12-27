import request from 'supertest';

const client = request(`http://localhost:${APP_PORT}`);

describe('Query Complexity - Unauthenticated fragment expansion', () => {
  it('should reject an exponentially expanding fragment chain', async () => {
    const fragmentDefinitions = Array.from({ length: 24 }, (_, index) =>
      index === 0
        ? 'fragment Fragment0 on User { id email }'
        : `fragment Fragment${index} on User { ...Fragment${index - 1} ...Fragment${index - 1} }`,
    ).join('\n');

    const response = await client.post('/metadata').send({
      query: `${fragmentDefinitions}\nquery { currentUser { ...Fragment23 } }`,
    });

    expect(response.body.errors).toBeDefined();
    expect(response.body.errors[0].message).toContain(
      'Query too complex - Too many fields requested',
    );
  });

  it('should reject a fragment cycle', async () => {
    const response = await client.post('/metadata').send({
      query: `
        fragment UserFields on User { id ...ProfileFields }
        fragment ProfileFields on User { email ...UserFields }
        query { currentUser { ...UserFields } }
      `,
    });

    expect(response.body.errors).toBeDefined();
    expect(response.body.errors[0].message).toContain(
      'Query too complex - Fragment cycle detected',
    );
  });
});
