import { afterEach, describe, expect, it, vi } from 'vitest';

import { linkTypeMap } from '../genql/runtime/linkTypeMap';

const TYPE_MAP = {
  scalars: [1, 2],
  types: {
    Query: JSON.stringify({ person: [3, { id: [1, 'ID!'], name: [2] }] }),
    ID: '{}',
    String: '{}',
    Person: JSON.stringify({ id: [1], name: [2], company: [4] }),
    Company: JSON.stringify({ id: [1], people: [3] }),
  },
};

describe('linkTypeMap', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should link fields, arguments and types that reference each other', () => {
    const { Query, Mutation } = linkTypeMap(TYPE_MAP);
    const person = Query?.fields?.person;
    const company = person?.type.fields?.company?.type;

    expect(person?.args).toEqual({ id: 'ID!', name: 'String' });
    expect(person?.type.scalar).toEqual(['id', 'name']);
    expect(company?.name).toBe('Company');
    expect(company?.fields?.people?.type).toBe(person?.type);
    expect(Mutation).toBeUndefined();
  });

  it('should parse a type only once, when it is first reached', () => {
    const parse = vi.spyOn(JSON, 'parse');
    const { Query } = linkTypeMap(TYPE_MAP);

    expect(parse).toHaveBeenCalledTimes(1);

    Query?.fields?.person?.type;
    Query?.fields?.person?.type;

    expect(parse).toHaveBeenCalledTimes(2);
  });
});
