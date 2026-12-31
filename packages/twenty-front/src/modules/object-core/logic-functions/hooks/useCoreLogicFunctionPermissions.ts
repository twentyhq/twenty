import { isDefined } from 'twenty-shared/utils';

import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import {
  PermissionFlagType,
  type LogicFunction,
} from '~/generated-metadata/graphql';

export const useCoreLogicFunctionPermissions = (
  logicFunction:
    | Partial<Pick<LogicFunction, 'applicationId' | 'canRunOnDemand'>>
    | null
    | undefined,
) => {
  const hasRunPermission = useHasPermissionFlag(
    PermissionFlagType.LOGIC_FUNCTION_RUN,
  );
  const hasDeletePermission = useHasPermissionFlag(
    PermissionFlagType.LOGIC_FUNCTION_DELETE,
  );
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  return {
    canTest: hasRunPermission && logicFunction?.canRunOnDemand === true,
    canDelete:
      hasDeletePermission &&
      isDefined(logicFunction) &&
      getIsMetadataItemCustom(logicFunction),
  };
};
