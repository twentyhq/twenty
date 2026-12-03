import { updateParentForeignKeyAggregators } from '@/metadata-store/utils/updateParentForeignKeyAggregators';

const VIEW_FIELDS_RELATION = {
  childMetadataEntityKey: 'viewFields' as const,
  foreignKey: 'viewId',
  foreignKeyAggregator: 'viewFieldIds',
};

describe('updateParentForeignKeyAggregators', () => {
  it('appends added children to parents that loaded the relation', () => {
    expect(
      updateParentForeignKeyAggregators({
        parents: [
          { id: 'loaded-view', viewFieldIds: ['field-1'] },
          { id: 'unloaded-view' },
        ],
        relation: VIEW_FIELDS_RELATION,
        addedChildren: [
          { id: 'field-2', viewId: 'loaded-view' },
          { id: 'field-3', viewId: 'unloaded-view' },
        ],
      }),
    ).toEqual([
      { id: 'loaded-view', viewFieldIds: ['field-1', 'field-2'] },
      { id: 'unloaded-view' },
    ]);
  });

  it('drops removed children from their parent', () => {
    expect(
      updateParentForeignKeyAggregators({
        parents: [{ id: 'view', viewFieldIds: ['field-1', 'field-2'] }],
        relation: VIEW_FIELDS_RELATION,
        removedChildren: [{ id: 'field-1', viewId: 'view' }],
      }),
    ).toEqual([{ id: 'view', viewFieldIds: ['field-2'] }]);
  });

  it('returns undefined when no parent changes', () => {
    expect(
      updateParentForeignKeyAggregators({
        parents: [{ id: 'view', viewFieldIds: ['field-1'] }],
        relation: VIEW_FIELDS_RELATION,
        addedChildren: [{ id: 'field-1', viewId: 'view' }],
      }),
    ).toBeUndefined();
  });
});
