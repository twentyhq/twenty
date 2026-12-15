import { assertNoToManyJoins } from 'src/engine/api/common/utils/assert-no-to-many-joins.util';

describe('assertNoToManyJoins', () => {
  it('allows joins that preserve one row per record', () => {
    expect(() =>
      assertNoToManyJoins({
        getJoinAliases: () => [{ name: 'company', isToMany: false }],
      }),
    ).not.toThrow();
  });

  it('reports only joins that can duplicate rows before the limit', () => {
    expect(() =>
      assertNoToManyJoins({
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
