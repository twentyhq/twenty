import { getRecordFromRecordNode } from '@/object-record/cache/utils/getRecordFromRecordNode';

describe('getRecordFromRecordNode', () => {
  it('should convert a simple record node', () => {
    const recordNode = {
      id: '123',
      __typename: 'Person',
      name: 'John Doe',
      email: 'john@example.com',
    };

    const result = getRecordFromRecordNode({ recordNode });

    expect(result).toMatchSnapshot();
  });

  it('should handle nested object fields', () => {
    const recordNode = {
      id: '123',
      __typename: 'Person',
      name: {
        __typename: 'FullName',
        firstName: 'John',
        lastName: 'Doe',
      },
    };

    const result = getRecordFromRecordNode({ recordNode });

    expect(result).toMatchSnapshot();
  });

  it('should handle connection fields with edges', () => {
    const recordNode = {
      id: '123',
      __typename: 'Company',
      name: 'Acme Inc',
      people: {
        edges: [
          {
            node: {
              id: '456',
              __typename: 'Person',
              name: 'John Doe',
            },
          },
          {
            node: {
              id: '789',
              __typename: 'Person',
              name: 'Jane Smith',
            },
          },
        ],
      },
    };

    const result = getRecordFromRecordNode({ recordNode });

    expect(result).toMatchSnapshot();
  });

  it('should keep the total count of a connection under a sibling key', () => {
    const recordNode = {
      id: '123',
      __typename: 'Company',
      people_0123456789abcdef: {
        totalCount: 3,
        edges: [{ node: { id: '456', __typename: 'Person' } }],
      },
    };

    expect(getRecordFromRecordNode({ recordNode })).toEqual({
      id: '123',
      __typename: 'Company',
      people_0123456789abcdef: [{ id: '456', __typename: 'Person' }],
      people_0123456789abcdefTotalCount: 3,
    });
  });

  it('should keep each aggregate of a connection under its own sibling key', () => {
    const recordNode = {
      id: '123',
      __typename: 'Company',
      opportunities_0123456789abcdef: {
        __typename: 'OpportunityConnection',
        sumAmountAmountMicros: 1500000000,
        minCloseDate: null,
        edges: [],
      },
    };

    expect(getRecordFromRecordNode({ recordNode })).toEqual({
      id: '123',
      __typename: 'Company',
      opportunities_0123456789abcdef: [],
      opportunities_0123456789abcdefSumAmountAmountMicros: 1500000000,
      opportunities_0123456789abcdefMinCloseDate: null,
    });
  });

  it('keeps zero and null aggregates without inventing a list of records', () => {
    const recordNode = {
      id: '123',
      __typename: 'Company',
      opportunities_0123456789abcdef: {
        __typename: 'OpportunityConnection',
        totalCount: 0,
        minCloseDate: null,
      },
    };

    expect(getRecordFromRecordNode({ recordNode })).toStrictEqual({
      id: '123',
      __typename: 'Company',
      opportunities_0123456789abcdefTotalCount: 0,
      opportunities_0123456789abcdefMinCloseDate: null,
    });
  });

  it('keeps raw JSON and to-one records with aggregate-like fields intact', () => {
    const recordNode = {
      id: '123',
      __typename: 'Company',
      metadata: { totalCount: 2, minCloseDate: null },
      details_0123456789abcdef: { totalCount: 4 },
      owner_0123456789abcdef: {
        id: '456',
        __typename: 'SocialConnection',
        totalCount: 3,
      },
    };

    expect(getRecordFromRecordNode({ recordNode })).toStrictEqual(recordNode);
  });

  it('should handle null and undefined values', () => {
    const recordNode = {
      id: '123',
      __typename: 'Person',
      name: 'John Doe',
      email: null,
      phone: undefined,
    };

    const result = getRecordFromRecordNode({ recordNode });

    expect(result).toMatchSnapshot();
  });

  it('should handle array values', () => {
    const recordNode = {
      id: '123',
      __typename: 'Person',
      tags: ['developer', 'designer'],
      scores: [100, 200, 300],
    };

    const result = getRecordFromRecordNode({ recordNode });

    expect(result).toMatchSnapshot();
  });

  it('should handle deeply nested structures', () => {
    const recordNode = {
      id: '123',
      __typename: 'Workspace',
      settings: {
        __typename: 'WorkspaceSettings',
        display: {
          __typename: 'DisplaySettings',
          theme: 'dark',
          layout: 'compact',
        },
      },
    };

    const result = getRecordFromRecordNode({ recordNode });

    expect(result).toMatchSnapshot();
  });

  it('should handle mixed nested objects and connections', () => {
    const recordNode = {
      id: '123',
      __typename: 'Company',
      name: 'Acme Inc',
      address: {
        __typename: 'Address',
        city: 'New York',
        country: 'USA',
      },
      employees: {
        edges: [
          {
            node: {
              id: '456',
              __typename: 'Person',
              name: {
                __typename: 'FullName',
                firstName: 'John',
                lastName: 'Doe',
              },
            },
          },
        ],
      },
    };

    const result = getRecordFromRecordNode({ recordNode });

    expect(result).toMatchSnapshot();
  });
});
