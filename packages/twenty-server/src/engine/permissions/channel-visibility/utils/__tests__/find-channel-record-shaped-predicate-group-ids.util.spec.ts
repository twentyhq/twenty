import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

import { findChannelRecordShapedPredicateGroupIds } from 'src/engine/permissions/channel-visibility/utils/find-channel-record-shaped-predicate-group-ids.util';

const buildPredicate = ({
  groupId,
  fieldMetadataId = 'target-message',
  operand = RowLevelPermissionPredicateOperand.IS_EMPTY,
}: {
  groupId: string;
  fieldMetadataId?: string;
  operand?: RowLevelPermissionPredicateOperand;
}) => ({
  fieldMetadataId,
  relationFieldMetadataId: null,
  operand,
  rowLevelPermissionPredicateGroupId: groupId,
});

const findIds = (
  predicateGroups: {
    id: string;
    parentRowLevelPermissionPredicateGroupId: string | null;
  }[],
  predicates: ReturnType<typeof buildPredicate>[],
) =>
  findChannelRecordShapedPredicateGroupIds({
    predicateGroups,
    predicates,
    channelRecordFieldMetadataIds: ['target-message', 'calendar-event'],
  });

describe('findChannelRecordShapedPredicateGroupIds', () => {
  it('keeps a recreated default rule, whatever its id', () => {
    expect(
      findIds(
        [{ id: 'recreated', parentRowLevelPermissionPredicateGroupId: null }],
        [buildPredicate({ groupId: 'recreated' })],
      ),
    ).toEqual(['recreated']);
  });

  it('ignores rules that do more than hide channel records', () => {
    expect(
      findIds(
        [
          { id: 'other-field', parentRowLevelPermissionPredicateGroupId: null },
          { id: 'not-empty', parentRowLevelPermissionPredicateGroupId: null },
          {
            id: 'two-conditions',
            parentRowLevelPermissionPredicateGroupId: null,
          },
          { id: 'nested', parentRowLevelPermissionPredicateGroupId: 'parent' },
        ],
        [
          buildPredicate({ groupId: 'other-field', fieldMetadataId: 'name' }),
          buildPredicate({
            groupId: 'not-empty',
            operand: RowLevelPermissionPredicateOperand.IS_NOT_EMPTY,
          }),
          buildPredicate({ groupId: 'two-conditions' }),
          buildPredicate({
            groupId: 'two-conditions',
            fieldMetadataId: 'name',
          }),
          buildPredicate({ groupId: 'nested' }),
        ],
      ),
    ).toEqual([]);
  });

  it('ignores a channel record condition with nested groups under it', () => {
    expect(
      findIds(
        [
          { id: 'root', parentRowLevelPermissionPredicateGroupId: null },
          { id: 'child', parentRowLevelPermissionPredicateGroupId: 'root' },
        ],
        [
          buildPredicate({ groupId: 'root' }),
          buildPredicate({ groupId: 'child', fieldMetadataId: 'name' }),
        ],
      ),
    ).toEqual([]);
  });
});
