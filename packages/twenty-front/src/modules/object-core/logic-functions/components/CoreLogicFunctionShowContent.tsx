import { useLingui } from '@lingui/react/macro';
import { useParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { useGetOneLogicFunction } from '@/logic-functions/hooks/useGetOneLogicFunction';
import { CoreLogicFunctionContent } from '@/object-core/logic-functions/components/CoreLogicFunctionContent';
import { PageContentSkeletonLoader } from '~/loading/components/PageContentSkeletonLoader';
import { useNavigateToNotFoundOnLoadFailure } from '~/pages/settings/ai/hooks/useNavigateToNotFoundOnLoadFailure';

export const CoreLogicFunctionShowContent = () => {
  const { t } = useLingui();
  const { logicFunctionId = '' } = useParams<{ logicFunctionId: string }>();

  const { logicFunction, loading } = useGetOneLogicFunction({
    id: logicFunctionId,
  });

  const hasFailedToLoad = !loading && !isDefined(logicFunction);

  useNavigateToNotFoundOnLoadFailure({
    hasFailedToLoad,
    notFoundMessage: t`Function not found`,
  });

  if (hasFailedToLoad) {
    return null;
  }

  if (!isDefined(logicFunction)) {
    return <PageContentSkeletonLoader />;
  }

  return (
    <CoreLogicFunctionContent
      key={logicFunction.id}
      logicFunction={logicFunction}
    />
  );
};
