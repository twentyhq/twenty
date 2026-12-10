import { validateNavigationMenuItemConditionalAvailability } from 'src/engine/metadata-modules/flat-navigation-menu-item/validators/utils/validate-navigation-menu-item-conditional-availability.util';
import { NavigationMenuItemExceptionCode } from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.exception';

describe('validateNavigationMenuItemConditionalAvailability', () => {
  it('should accept no rule', () => {
    expect(
      validateNavigationMenuItemConditionalAvailability({
        conditionalAvailability: null,
      }),
    ).toEqual([]);
  });

  it('should accept a role rule', () => {
    expect(
      validateNavigationMenuItemConditionalAvailability({
        conditionalAvailability: {
          type: 'COMPARISON',
          operator: 'EQUAL',
          left: { type: 'VARIABLE', path: 'currentRole.universalIdentifier' },
          right: { type: 'LITERAL', value: 'admin-role' },
        },
      }),
    ).toEqual([]);
  });

  it('should reject a rule that reads the current record', () => {
    const errors = validateNavigationMenuItemConditionalAvailability({
      conditionalAvailability: {
        type: 'COMPARISON',
        operator: 'EQUAL',
        left: { type: 'VARIABLE', path: 'currentRecord.stage' },
        right: { type: 'LITERAL', value: 'WON' },
      },
    });

    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({
      code: NavigationMenuItemExceptionCode.INVALID_NAVIGATION_MENU_ITEM_INPUT,
      value: { isValid: false, errorCode: 'UNKNOWN_NAME' },
    });
  });

  it('should reject a node it cannot read', () => {
    const errors = validateNavigationMenuItemConditionalAvailability({
      conditionalAvailability: { type: 'NOT_A_NODE' },
    });

    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({
      value: { isValid: false, errorCode: 'INVALID_NODE' },
    });
  });
});
