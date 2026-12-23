import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { IndexMetadataExceptionCode } from 'src/engine/metadata-modules/index-metadata/index-field-metadata.exception';
import { validateFlatIndexIsEntitled } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-index-is-entitled.util';

const CUSTOM_INDEX = {
  name: 'IDX_custom',
  isUnique: false,
  isSystemSideEffect: false,
};

const USER_BUILD_OPTIONS = { isSystemBuild: false };

describe('validateFlatIndexIsEntitled', () => {
  it.each([
    ['revoked', { [BillingEntitlementKey.CUSTOM_INDEXES]: false }],
    ['missing', {}],
  ])(
    'should refuse a custom index when the entitlement is %s',
    (_, billingEntitlements) => {
      expect(
        validateFlatIndexIsEntitled({
          flatIndex: CUSTOM_INDEX,
          billingEntitlements,
          buildOptions: USER_BUILD_OPTIONS,
        })?.code,
      ).toBe(IndexMetadataExceptionCode.CUSTOM_INDEXES_NOT_ENTITLED);
    },
  );

  it('should allow a custom index when the workspace is entitled', () => {
    expect(
      validateFlatIndexIsEntitled({
        flatIndex: CUSTOM_INDEX,
        billingEntitlements: { [BillingEntitlementKey.CUSTOM_INDEXES]: true },
        buildOptions: USER_BUILD_OPTIONS,
      }),
    ).toBeUndefined();
  });

  it.each([
    ['a unique index', { ...CUSTOM_INDEX, isUnique: true }],
    [
      'an index created by the engine',
      { ...CUSTOM_INDEX, isSystemSideEffect: true },
    ],
  ])('should allow %s without the entitlement', (_, flatIndex) => {
    expect(
      validateFlatIndexIsEntitled({
        flatIndex,
        billingEntitlements: {},
        buildOptions: USER_BUILD_OPTIONS,
      }),
    ).toBeUndefined();
  });

  it('should allow a custom index in a system build', () => {
    expect(
      validateFlatIndexIsEntitled({
        flatIndex: CUSTOM_INDEX,
        billingEntitlements: {},
        buildOptions: { isSystemBuild: true },
      }),
    ).toBeUndefined();
  });
});
