import { getBillingPlanApplicationCell } from '@/settings/billing/utils/getBillingPlanApplicationCell';
import { i18n } from '@lingui/core';
import { isDefined } from 'twenty-shared/utils';
import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

const { CONNECTED_ACCOUNT, WORKSPACE_MEMBER } = ApplicationBillingPriceUnit;

const describeCell = ({
  freeQuantity = null,
  inclusion,
  per = CONNECTED_ACCOUNT,
}: {
  freeQuantity?: number | null;
  inclusion?: Partial<{
    includedPerWorkspace: number;
    includedPerWorkspaceMember: number;
    isFullyIncluded: boolean;
  }>;
  per?: ApplicationBillingPriceUnit | null;
}) => {
  const cell = getBillingPlanApplicationCell({
    amount: '$7',
    inclusion: isDefined(inclusion)
      ? {
          includedPerWorkspace: 0,
          includedPerWorkspaceMember: 0,
          isFullyIncluded: false,
          ...inclusion,
        }
      : undefined,
    price: { freeQuantity, per },
  });

  return cell.kind === 'text'
    ? [cell.text, cell.detail]
        .filter(isDefined)
        .map((message) => i18n._(message))
    : cell.kind;
};

describe('getBillingPlanApplicationCell', () => {
  it.each([
    [CONNECTED_ACCOUNT, '$7/account/month'],
    [WORKSPACE_MEMBER, '$7/user/month'],
    [null, '$7/month'],
  ])('should show the price when nothing is free (per %s)', (per, text) => {
    expect(describeCell({ per })).toEqual([text]);
  });

  it.each([
    [{ includedPerWorkspaceMember: 1 }, '1 free account/user'],
    [{ includedPerWorkspaceMember: 2 }, '2 free accounts/user'],
    [{ includedPerWorkspace: 5 }, '5 free accounts/workspace'],
    [
      { includedPerWorkspaceMember: 1, includedPerWorkspace: 5 },
      '1 free account/user + 5/workspace',
    ],
  ])('should show the free accounts of %j', (inclusion, text) => {
    expect(describeCell({ inclusion })).toEqual([
      text,
      'then $7/account/month',
    ]);
  });

  it('should add the free quantity of the price to what the plan includes', () => {
    expect(describeCell({ freeQuantity: 2 })).toEqual([
      '2 free accounts/workspace',
      'then $7/account/month',
    ]);
    expect(
      describeCell({ freeQuantity: 2, inclusion: { includedPerWorkspace: 3 } }),
    ).toEqual(['5 free accounts/workspace', 'then $7/account/month']);
  });

  it('should show the free users of a price per member', () => {
    expect(
      describeCell({
        inclusion: { includedPerWorkspace: 5 },
        per: WORKSPACE_MEMBER,
      }),
    ).toEqual(['5 free users/workspace', 'then $7/user/month']);
  });

  it.each([
    [CONNECTED_ACCOUNT, { isFullyIncluded: true }],
    [WORKSPACE_MEMBER, { includedPerWorkspaceMember: 1 }],
    [null, { includedPerWorkspace: 1 }],
    [null, { includedPerWorkspaceMember: 1 }],
  ])(
    'should show the price as included when nothing is left to bill (per %s, %j)',
    (per, inclusion) => {
      expect(describeCell({ inclusion, per })).toBe('included');
    },
  );
});
