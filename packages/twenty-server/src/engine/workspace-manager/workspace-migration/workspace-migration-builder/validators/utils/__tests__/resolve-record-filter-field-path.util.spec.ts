import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { RECORD_FILTER_FIELD_PATH_FAILURE_REASON } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/constants/record-filter-field-path-failure-reason.constant';
import { resolveRecordFilterFieldPath } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/resolve-record-filter-field-path.util';

const buildFlatFieldMetadata = (
  overrides: Partial<UniversalFlatFieldMetadata>,
) =>
  ({
    type: FieldMetadataType.TEXT,
    isActive: true,
    morphId: null,
    relationTargetObjectMetadataUniversalIdentifier: null,
    ...overrides,
  }) as UniversalFlatFieldMetadata;

const buildRelationFlatFieldMetadata = ({
  relationType,
  ...overrides
}: Partial<UniversalFlatFieldMetadata> & { relationType: RelationType }) =>
  buildFlatFieldMetadata({
    type: FieldMetadataType.RELATION,
    universalSettings: { relationType },
    ...overrides,
  } as Partial<UniversalFlatFieldMetadata>);

const personCompany = buildRelationFlatFieldMetadata({
  universalIdentifier: 'person-company',
  objectMetadataUniversalIdentifier: 'person',
  relationTargetObjectMetadataUniversalIdentifier: 'company',
  relationType: RelationType.MANY_TO_ONE,
});
const personListMemberships = buildRelationFlatFieldMetadata({
  universalIdentifier: 'person-list-memberships',
  objectMetadataUniversalIdentifier: 'person',
  relationTargetObjectMetadataUniversalIdentifier: 'list-member',
  relationType: RelationType.ONE_TO_MANY,
});
const companyName = buildFlatFieldMetadata({
  universalIdentifier: 'company-name',
  objectMetadataUniversalIdentifier: 'company',
});
const companyPeople = buildRelationFlatFieldMetadata({
  universalIdentifier: 'company-people',
  objectMetadataUniversalIdentifier: 'company',
  relationTargetObjectMetadataUniversalIdentifier: 'person',
  relationType: RelationType.ONE_TO_MANY,
});
const companyAccountOwner = buildRelationFlatFieldMetadata({
  universalIdentifier: 'company-account-owner',
  objectMetadataUniversalIdentifier: 'company',
  relationTargetObjectMetadataUniversalIdentifier: 'workspace-member',
  relationType: RelationType.MANY_TO_ONE,
});
const companyArchivedNote = buildFlatFieldMetadata({
  universalIdentifier: 'company-archived-note',
  objectMetadataUniversalIdentifier: 'company',
  isActive: false,
});
const listMemberList = buildRelationFlatFieldMetadata({
  universalIdentifier: 'list-member-list',
  objectMetadataUniversalIdentifier: 'list-member',
  relationTargetObjectMetadataUniversalIdentifier: 'list',
  relationType: RelationType.MANY_TO_ONE,
});
const opportunityName = buildFlatFieldMetadata({
  universalIdentifier: 'opportunity-name',
  objectMetadataUniversalIdentifier: 'opportunity',
});
const taskTargetHead = buildFlatFieldMetadata({
  universalIdentifier: 'task-target-morph',
  type: FieldMetadataType.MORPH_RELATION,
  morphId: 'task-target-morph',
  objectMetadataUniversalIdentifier: 'task-target',
  universalSettings: { relationType: RelationType.MANY_TO_ONE },
} as Partial<UniversalFlatFieldMetadata>);
const taskTargetCompanyMember = buildFlatFieldMetadata({
  universalIdentifier: 'task-target-company',
  type: FieldMetadataType.MORPH_RELATION,
  morphId: 'task-target-morph',
  objectMetadataUniversalIdentifier: 'task-target',
  relationTargetObjectMetadataUniversalIdentifier: 'company',
  universalSettings: { relationType: RelationType.MANY_TO_ONE },
} as Partial<UniversalFlatFieldMetadata>);
const taskTargetOpportunityMember = buildFlatFieldMetadata({
  universalIdentifier: 'task-target-opportunity',
  type: FieldMetadataType.MORPH_RELATION,
  morphId: 'task-target-morph',
  objectMetadataUniversalIdentifier: 'task-target',
  relationTargetObjectMetadataUniversalIdentifier: 'opportunity',
  universalSettings: { relationType: RelationType.MANY_TO_ONE },
} as Partial<UniversalFlatFieldMetadata>);

const flatFieldMetadataMaps = {
  byUniversalIdentifier: Object.fromEntries(
    [
      personCompany,
      personListMemberships,
      companyName,
      companyPeople,
      companyAccountOwner,
      companyArchivedNote,
      listMemberList,
      opportunityName,
      taskTargetHead,
      taskTargetCompanyMember,
      taskTargetOpportunityMember,
    ].map((flatFieldMetadata) => [
      flatFieldMetadata.universalIdentifier,
      flatFieldMetadata,
    ]),
  ),
};

const resolve = ({
  flatFieldMetadata,
  objectMetadataUniversalIdentifier = flatFieldMetadata.objectMetadataUniversalIdentifier,
  relationTargetFieldMetadataUniversalIdentifier = null,
}: {
  flatFieldMetadata: UniversalFlatFieldMetadata;
  objectMetadataUniversalIdentifier?: string;
  relationTargetFieldMetadataUniversalIdentifier?: string | null;
}) =>
  resolveRecordFilterFieldPath({
    flatFieldMetadata,
    objectMetadataUniversalIdentifier,
    relationTargetFieldMetadataUniversalIdentifier,
    flatFieldMetadataMaps,
  });

describe('resolveRecordFilterFieldPath', () => {
  describe('without a related record field', () => {
    it('compares a field of the filtered object', () => {
      expect(resolve({ flatFieldMetadata: companyName })).toEqual({
        comparedFlatFieldMetadata: companyName,
      });
    });

    it('compares a many-to-one relation through its join column', () => {
      expect(resolve({ flatFieldMetadata: personCompany })).toEqual({
        comparedFlatFieldMetadata: personCompany,
      });
    });

    it('compares a morph relation head', () => {
      expect(resolve({ flatFieldMetadata: taskTargetHead })).toEqual({
        comparedFlatFieldMetadata: taskTargetHead,
      });
    });

    it('rejects a field of another object', () => {
      expect(
        resolve({
          flatFieldMetadata: companyName,
          objectMetadataUniversalIdentifier: 'person',
        }),
      ).toEqual({
        failureReason:
          RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_ON_FILTERED_OBJECT,
      });
    });

    it('rejects a one-to-many relation, which has no join column', () => {
      expect(resolve({ flatFieldMetadata: companyPeople })).toEqual({
        failureReason:
          RECORD_FILTER_FIELD_PATH_FAILURE_REASON.ONE_TO_MANY_RELATION_COMPARED,
      });
    });
  });

  describe('with a related record field', () => {
    it('follows a many-to-one relation to a field of the related object', () => {
      expect(
        resolve({
          flatFieldMetadata: personCompany,
          relationTargetFieldMetadataUniversalIdentifier: 'company-name',
        }),
      ).toEqual({ comparedFlatFieldMetadata: companyName });
    });

    it('follows a many-to-one relation to a many-to-one relation of the related object', () => {
      expect(
        resolve({
          flatFieldMetadata: personCompany,
          relationTargetFieldMetadataUniversalIdentifier:
            'company-account-owner',
        }),
      ).toEqual({ comparedFlatFieldMetadata: companyAccountOwner });
    });

    it('follows a one-to-many relation to a field of the related records', () => {
      expect(
        resolve({
          flatFieldMetadata: personListMemberships,
          relationTargetFieldMetadataUniversalIdentifier: 'list-member-list',
        }),
      ).toEqual({ comparedFlatFieldMetadata: listMemberList });
    });

    it('follows a morph relation head to a field of any morph target', () => {
      expect(
        resolve({
          flatFieldMetadata: taskTargetHead,
          relationTargetFieldMetadataUniversalIdentifier: 'opportunity-name',
        }),
      ).toEqual({ comparedFlatFieldMetadata: opportunityName });
    });

    it('follows a morph relation member to a field of a sibling target', () => {
      expect(
        resolve({
          flatFieldMetadata: taskTargetCompanyMember,
          relationTargetFieldMetadataUniversalIdentifier: 'opportunity-name',
        }),
      ).toEqual({ comparedFlatFieldMetadata: opportunityName });
    });

    it('rejects a field that is not a relation', () => {
      expect(
        resolve({
          flatFieldMetadata: companyName,
          relationTargetFieldMetadataUniversalIdentifier: 'company-name',
        }),
      ).toEqual({
        failureReason:
          RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_A_TRAVERSABLE_RELATION,
      });
    });

    it('rejects a morph one-to-many relation, which the query cannot traverse', () => {
      expect(
        resolve({
          flatFieldMetadata: {
            ...taskTargetHead,
            universalSettings: { relationType: RelationType.ONE_TO_MANY },
          } as UniversalFlatFieldMetadata,
          relationTargetFieldMetadataUniversalIdentifier: 'company-name',
        }),
      ).toEqual({
        failureReason:
          RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_A_TRAVERSABLE_RELATION,
      });
    });

    it('rejects a field of another object than the related one', () => {
      expect(
        resolve({
          flatFieldMetadata: personCompany,
          relationTargetFieldMetadataUniversalIdentifier: 'opportunity-name',
        }),
      ).toEqual({
        failureReason:
          RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_ON_RELATION_TARGET_OBJECT,
      });
    });

    it('rejects a related record field missing from the workspace', () => {
      expect(
        resolve({
          flatFieldMetadata: personCompany,
          relationTargetFieldMetadataUniversalIdentifier: 'missing-field',
        }),
      ).toEqual({
        failureReason:
          RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_ON_RELATION_TARGET_OBJECT,
      });
    });

    it('rejects a deactivated related record field', () => {
      expect(
        resolve({
          flatFieldMetadata: personCompany,
          relationTargetFieldMetadataUniversalIdentifier:
            'company-archived-note',
        }),
      ).toEqual({
        failureReason: RECORD_FILTER_FIELD_PATH_FAILURE_REASON.INACTIVE,
      });
    });

    it('rejects a one-to-many relation of the related object', () => {
      expect(
        resolve({
          flatFieldMetadata: personCompany,
          relationTargetFieldMetadataUniversalIdentifier: 'company-people',
        }),
      ).toEqual({
        failureReason:
          RECORD_FILTER_FIELD_PATH_FAILURE_REASON.ONE_TO_MANY_RELATION_COMPARED,
      });
    });
  });
});
