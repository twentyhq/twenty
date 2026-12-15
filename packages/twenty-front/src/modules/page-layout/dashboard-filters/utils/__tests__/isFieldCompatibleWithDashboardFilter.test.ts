import { type FieldMetadataItemRelation } from '@/object-metadata/types/FieldMetadataItemRelation';
import { isFieldCompatibleWithDashboardFilter } from '@/page-layout/dashboard-filters/utils/isFieldCompatibleWithDashboardFilter';
import { FieldMetadataType } from 'twenty-shared/types';
import {
  PageLayoutFilterType,
  RelationType,
} from '~/generated-metadata/graphql';

const buildManyToOneRelation = (
  targetObjectMetadataId: string,
): FieldMetadataItemRelation => ({
  type: RelationType.MANY_TO_ONE,
  sourceFieldMetadata: { id: 'source-field', name: 'source' },
  targetFieldMetadata: { id: 'target-field', name: 'target' },
  sourceObjectMetadata: {
    id: 'opportunity-object-id',
    nameSingular: 'opportunity',
    namePlural: 'opportunities',
  },
  targetObjectMetadata: {
    id: targetObjectMetadataId,
    nameSingular: 'target',
    namePlural: 'targets',
  },
});

const workspaceMemberFilter = {
  type: PageLayoutFilterType.RELATION,
  targetObjectMetadataId: 'workspace-member-object-id',
};

describe('isFieldCompatibleWithDashboardFilter', () => {
  it('should accept a relation field pointing to the filter target object', () => {
    expect(
      isFieldCompatibleWithDashboardFilter({
        field: {
          type: FieldMetadataType.RELATION,
          relation: buildManyToOneRelation('workspace-member-object-id'),
        },
        filter: workspaceMemberFilter,
      }),
    ).toBe(true);
  });

  it('should reject a relation field pointing to another object', () => {
    expect(
      isFieldCompatibleWithDashboardFilter({
        field: {
          type: FieldMetadataType.RELATION,
          relation: buildManyToOneRelation('company-object-id'),
        },
        filter: workspaceMemberFilter,
      }),
    ).toBe(false);
  });

  it('should reject a field of another filter type', () => {
    expect(
      isFieldCompatibleWithDashboardFilter({
        field: { type: FieldMetadataType.DATE },
        filter: workspaceMemberFilter,
      }),
    ).toBe(false);
  });
});
