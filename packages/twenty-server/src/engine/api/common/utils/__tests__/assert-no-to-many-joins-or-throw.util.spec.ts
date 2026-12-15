import { assertNoToManyJoinsOrThrow } from 'src/engine/api/common/utils/assert-no-to-many-joins-or-throw.util';

describe('assertNoToManyJoinsOrThrow', () => {
  it('allows joins that preserve one row per record', () => {
    expect(() =>
      assertNoToManyJoinsOrThrow({
        getJoinAliases: () => [{ name: 'company', isToMany: false }],
      }),
    ).not.toThrow();
  });

  it('reports only joins that can duplicate rows before the limit', () => {
    expect(() =>
      assertNoToManyJoinsOrThrow({
        getJoinAliases: () => [
          { name: 'company', isToMany: false },
          { name: 'people', isToMany: true },
          { name: 'tasks', isToMany: true },
        ],
      }),
    ).toThrow(
      'Cannot filter or order through people, tasks: only to-one relations are supported',
    );
  });
});
