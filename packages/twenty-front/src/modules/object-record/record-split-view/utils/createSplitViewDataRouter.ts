import { isNumber } from '@sniptt/guards';
import {
  type DataRouter,
  type RouterNavigateOptions,
  type To,
} from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type PrepareSplitViewNavigation } from '@/object-record/record-split-view/types/PrepareSplitViewNavigation';

export const createSplitViewDataRouter = ({
  router,
  prepareNavigation,
}: {
  router: DataRouter;
  prepareNavigation: PrepareSplitViewNavigation;
}): DataRouter => {
  const navigate = (
    to: To | number | null,
    options?: RouterNavigateOptions,
  ) => {
    if (isNumber(to)) {
      return router.navigate(to);
    }

    if (!isDefined(to)) {
      return router.navigate(to, options);
    }

    const target = prepareNavigation({ to, state: options?.state });

    return router.navigate(target.to, { ...options, state: target.state });
  };

  return new Proxy(router, {
    get: (target, property, receiver) =>
      property === 'navigate'
        ? navigate
        : Reflect.get(target, property, receiver),
  });
};
