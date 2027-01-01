import { WORKSPACE_MEMBER_NAME_MAX_LENGTH } from 'twenty-shared/constants';

import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { assertWorkspaceMemberUpdateValuesAreValid } from 'src/engine/core-modules/user/utils/assert-workspace-member-update-values-are-valid.util';

describe('assertWorkspaceMemberUpdateValuesAreValid', () => {
  it.each(['Smaller', 'Default', 'Large', 'Larger', '90', '103', '125'])(
    'should accept uiScale %s',
    (uiScale) => {
      expect(() =>
        assertWorkspaceMemberUpdateValuesAreValid({ update: { uiScale } }),
      ).not.toThrow();
    },
  );

  it('should ignore updates that do not touch a value-checked field', () => {
    expect(() =>
      assertWorkspaceMemberUpdateValuesAreValid({
        update: { timeZone: 'Europe/Paris' },
      }),
    ).not.toThrow();
  });

  it.each([
    'smaller',
    'XL',
    '',
    'constructor',
    '89',
    '126',
    '103.5',
    103,
    null,
    ['Large'],
  ])('should reject uiScale %p', (uiScale) => {
    expect(() =>
      assertWorkspaceMemberUpdateValuesAreValid({ update: { uiScale } }),
    ).toThrow(UserInputError);
  });

  it('should reject a first name over the length limit', () => {
    expect(() =>
      assertWorkspaceMemberUpdateValuesAreValid({
        update: {
          name: {
            firstName: 'a'.repeat(WORKSPACE_MEMBER_NAME_MAX_LENGTH + 1),
            lastName: 'Doe',
          },
        },
      }),
    ).toThrow(UserInputError);
  });
});
