import { useQuery } from '@apollo/client/react';

import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import {
  type BillingApplicationInclusion,
  GetBillingApplicationInclusionsDocument,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

export const useBillingApplicationInclusions = ({
  skip,
}: {
  skip: boolean;
}): BillingApplicationInclusion[] => {
  const hasBillingPermission = useHasPermissionFlag(PermissionFlagType.BILLING);

  const { data } = useQuery(GetBillingApplicationInclusionsDocument, {
    skip: skip || !hasBillingPermission,
  });

  return data?.billingApplicationInclusions ?? [];
};
