import { FieldMetadataType } from 'twenty-shared/types';

import { isMorphRelationHeadOfTarget } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-relation-head-of-target.util';

const MORPH_ID = 'morph-id';

const target = {
  type: FieldMetadataType.MORPH_RELATION,
  universalIdentifier: 'target',
  morphId: MORPH_ID,
  objectMetadataUniversalIdentifier: 'object',
  applicationUniversalIdentifier: 'application',
};

const head = { ...target, universalIdentifier: MORPH_ID };

describe('isMorphRelationHeadOfTarget', () => {
  it('accepts the head on the same object owned by the same application', () => {
    expect(isMorphRelationHeadOfTarget({ candidateHead: head, target })).toBe(
      true,
    );
  });

  it.each([
    {
      case: 'a field that is not a morph relation head',
      candidateHead: { ...head, type: FieldMetadataType.TEXT, morphId: null },
    },
    {
      case: 'a head on another object',
      candidateHead: { ...head, objectMetadataUniversalIdentifier: 'other' },
    },
    {
      case: 'a head owned by another application',
      candidateHead: { ...head, applicationUniversalIdentifier: 'other' },
    },
  ])('rejects $case', ({ candidateHead }) => {
    expect(isMorphRelationHeadOfTarget({ candidateHead, target })).toBe(false);
  });
});
