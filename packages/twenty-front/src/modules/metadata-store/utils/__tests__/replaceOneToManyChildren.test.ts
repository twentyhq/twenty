import { replaceOneToManyChildren } from '@/metadata-store/utils/replaceOneToManyChildren';

describe('replaceOneToManyChildren', () => {
  it('replaces the children of the given parents and keeps the others', () => {
    expect(
      replaceOneToManyChildren({
        children: [
          { id: 'field-1', viewId: 'view-1' },
          { id: 'field-2', viewId: 'view-2' },
        ],
        foreignKey: 'viewId',
        parentIds: ['view-1'],
        replacingChildren: [{ id: 'field-3', viewId: 'view-1' }],
      }),
    ).toEqual([
      { id: 'field-2', viewId: 'view-2' },
      { id: 'field-3', viewId: 'view-1' },
    ]);
  });
});
