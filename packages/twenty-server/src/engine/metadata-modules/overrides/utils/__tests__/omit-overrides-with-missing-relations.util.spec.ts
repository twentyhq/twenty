import { omitOverridesWithMissingRelations } from 'src/engine/metadata-modules/overrides/utils/omit-overrides-with-missing-relations.util';

const WORKSPACE = 'workspace-application';

const omitForFilter = (entry: Record<string, unknown>) =>
  omitOverridesWithMissingRelations({
    metadataName: 'viewFilter',
    overrides: { [WORKSPACE]: entry },
    relationKey: 'foreignKey',
    resolveIdentifier: ({ identifier }) =>
      identifier.startsWith('missing') ? undefined : identifier,
  });

describe('omitOverridesWithMissingRelations', () => {
  it('keeps overrides whose relations all exist', () => {
    const entry = {
      fieldMetadataId: 'field-id',
      value: 'hot',
      viewFilterGroupId: null,
    };

    expect(omitForFilter(entry)).toEqual({ [WORKSPACE]: entry });
  });

  it('drops only the relation when nothing depends on it', () => {
    expect(
      omitForFilter({
        viewFilterGroupId: 'missing-group-id',
        positionInViewFilterGroup: 2,
        value: 'hot',
      }),
    ).toEqual({ [WORKSPACE]: { positionInViewFilterGroup: 2, value: 'hot' } });
  });

  it('drops the operand and value along with a missing field', () => {
    expect(
      omitForFilter({
        isActive: false,
        fieldMetadataId: 'missing-field-id',
        operand: 'CONTAINS',
        value: 'hot',
        subFieldName: null,
        relationTargetFieldMetadataId: null,
      }),
    ).toEqual({ [WORKSPACE]: { isActive: false } });
  });
});
