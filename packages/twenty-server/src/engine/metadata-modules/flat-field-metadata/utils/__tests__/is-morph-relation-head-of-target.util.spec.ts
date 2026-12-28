import { FieldMetadataType } from 'twenty-shared/types';

import { isMorphRelationHeadOfTarget } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-relation-head-of-target.util';

const MORPH_ID = 'morph-id';

const target = {
  type: FieldMetadataType.MORPH_RELATION,
  universalIdentifier: 'target',
  morphId: MORPH_ID,
  objectMetadataUniversalIdentifier: 'object',
};

const head = { ...target, universalIdentifier: MORPH_ID };

describe('isMorphRelationHeadOfTarget', () => {
  it('accepts the head on the same object', () => {
    expect(isMorphRelationHeadOfTarget({ candidateHead: head, target })).toBe(
      true,
    );
  });

  it.each([
    {
      case: 'a field of another type',
      candidateHead: { ...head, type: FieldMetadataType.TEXT },
    },
    {
      case: 'another target of the morph relation',
      candidateHead: { ...head, universalIdentifier: 'other-target' },
    },
    {
      case: 'a head on another object',
      candidateHead: { ...head, objectMetadataUniversalIdentifier: 'other' },
    },
  ])('rejects $case', ({ candidateHead }) => {
    expect(isMorphRelationHeadOfTarget({ candidateHead, target })).toBe(false);
  });
});
