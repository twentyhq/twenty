import { getRoleVisibilityLabelMaps } from '@/settings/roles/role-permissions/visibility/utils/getRoleVisibilityLabelMaps';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';

describe('getRoleVisibilityLabelMaps', () => {
  it('labels only the roles that can be assigned to users', () => {
    const { roleLabelByUniversalIdentifier } = getRoleVisibilityLabelMaps({
      roles: [
        {
          universalIdentifier: 'sales-rep',
          label: 'Sales rep',
          canBeAssignedToUsers: true,
        },
        {
          universalIdentifier: 'agent-role',
          label: 'Agent role',
          canBeAssignedToUsers: false,
        },
        {
          universalIdentifier: null,
          label: 'Legacy',
          canBeAssignedToUsers: true,
        },
      ],
      objectMetadataItems: [],
    });

    expect([...roleLabelByUniversalIdentifier]).toEqual([
      ['sales-rep', 'Sales rep'],
    ]);
  });

  it('labels the fields of every object', () => {
    const field = (universalIdentifier: string, label: string) =>
      ({ universalIdentifier, label }) as FieldMetadataItem;

    const { fieldLabelByUniversalIdentifier } = getRoleVisibilityLabelMaps({
      roles: [],
      objectMetadataItems: [
        { fields: [field('employees', 'Employees')] },
        { fields: [field('stage', 'Stage')] },
      ],
    });

    expect(fieldLabelByUniversalIdentifier.get('employees')).toBe('Employees');
    expect(fieldLabelByUniversalIdentifier.get('stage')).toBe('Stage');
  });
});
