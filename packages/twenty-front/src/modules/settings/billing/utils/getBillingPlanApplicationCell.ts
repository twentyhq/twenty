import { type SettingsBillingPlanComparisonCell } from '@/settings/billing/types/SettingsBillingPlanComparison';
import { type MessageDescriptor } from '@lingui/core';
import { msg, plural } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import {
  type ApplicationBillingPrice,
  ApplicationBillingPriceUnit,
  type BillingPlanApplicationInclusion,
} from '~/generated-metadata/graphql';

type GetBillingPlanApplicationCellParams = {
  amount: string;
  inclusion:
    | Pick<
        BillingPlanApplicationInclusion,
        | 'includedPerWorkspace'
        | 'includedPerWorkspaceMember'
        | 'isFullyIncluded'
      >
    | undefined;
  price: Pick<ApplicationBillingPrice, 'freeQuantity' | 'per'>;
};

const getPriceText = ({
  amount,
  per,
}: {
  amount: string;
  per: ApplicationBillingPrice['per'];
}): MessageDescriptor => {
  switch (per) {
    case ApplicationBillingPriceUnit.CONNECTED_ACCOUNT:
      return msg`${amount}/account/month`;
    case ApplicationBillingPriceUnit.WORKSPACE_MEMBER:
      return msg`${amount}/user/month`;
    default:
      return msg`${amount}/month`;
  }
};

const getPriceDetail = ({
  amount,
  per,
}: {
  amount: string;
  per: ApplicationBillingPriceUnit;
}): MessageDescriptor =>
  per === ApplicationBillingPriceUnit.CONNECTED_ACCOUNT
    ? msg`then ${amount}/account/month`
    : msg`then ${amount}/user/month`;

const getFreeUnitsText = ({
  freePerWorkspace,
  freePerWorkspaceMember,
  per,
}: {
  freePerWorkspace: number;
  freePerWorkspaceMember: number;
  per: ApplicationBillingPriceUnit;
}): MessageDescriptor => {
  if (per === ApplicationBillingPriceUnit.WORKSPACE_MEMBER) {
    return msg`${plural(freePerWorkspace, {
      one: '# free user/workspace',
      other: '# free users/workspace',
    })}`;
  }

  if (freePerWorkspaceMember === 0) {
    return msg`${plural(freePerWorkspace, {
      one: '# free account/workspace',
      other: '# free accounts/workspace',
    })}`;
  }

  if (freePerWorkspace === 0) {
    return msg`${plural(freePerWorkspaceMember, {
      one: '# free account/user',
      other: '# free accounts/user',
    })}`;
  }

  return msg`${plural(freePerWorkspaceMember, {
    one: '# free account/user',
    other: '# free accounts/user',
  })} + ${freePerWorkspace}/workspace`;
};

// Mirrors the server billing: a price per member or for the whole workspace has no unit left to bill
// once the plan includes one per member.
export const getBillingPlanApplicationCell = ({
  amount,
  inclusion,
  price: { freeQuantity, per },
}: GetBillingPlanApplicationCellParams): SettingsBillingPlanComparisonCell => {
  const freePerWorkspaceMember = inclusion?.includedPerWorkspaceMember ?? 0;
  const includedPerWorkspace = inclusion?.includedPerWorkspace ?? 0;

  const isIncluded =
    inclusion?.isFullyIncluded === true ||
    (per !== ApplicationBillingPriceUnit.CONNECTED_ACCOUNT &&
      freePerWorkspaceMember > 0) ||
    (!isDefined(per) && includedPerWorkspace > 0);

  if (isIncluded) {
    return { kind: 'included' };
  }

  const freePerWorkspace = includedPerWorkspace + (freeQuantity ?? 0);

  if (
    !isDefined(per) ||
    (freePerWorkspaceMember === 0 && freePerWorkspace === 0)
  ) {
    return { kind: 'text', text: getPriceText({ amount, per }) };
  }

  return {
    detail: getPriceDetail({ amount, per }),
    kind: 'text',
    text: getFreeUnitsText({ freePerWorkspace, freePerWorkspaceMember, per }),
  };
};
