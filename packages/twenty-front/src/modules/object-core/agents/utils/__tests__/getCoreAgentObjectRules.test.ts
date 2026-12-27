import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

import { getCoreAgentObjectRules } from '@/object-core/agents/utils/getCoreAgentObjectRules';

describe('getCoreAgentObjectRules', () => {
  it('counts only the rules of the given object, once per field', () => {
    const role = {
      recordsPermissions: {
        objects: [
          {
            objectUniversalIdentifier: 'people',
            unreadableFields: ['email', 'phone'],
            uneditableFields: ['email', 'city'],
          },
          {
            objectUniversalIdentifier: 'companies',
            unreadableFields: ['name'],
            uneditableFields: ['name'],
            rowLevelRecordsPermissions: [
              {
                universalIdentifier: 'rule',
                predicates: [
                  {
                    universalIdentifier: 'predicate',
                    fieldUniversalIdentifier: 'name',
                    operand: RowLevelPermissionPredicateOperand.IS_EMPTY,
                  },
                ],
              },
            ],
          },
        ],
      },
    };

    expect(
      getCoreAgentObjectRules({ role, objectUniversalIdentifier: 'people' }),
    ).toEqual({
      hasRule: false,
      unreadableFieldCount: 2,
      readOnlyFieldCount: 1,
    });
    expect(
      getCoreAgentObjectRules({ role, objectUniversalIdentifier: 'companies' }),
    ).toEqual({
      hasRule: true,
      unreadableFieldCount: 1,
      readOnlyFieldCount: 0,
    });
  });
});
