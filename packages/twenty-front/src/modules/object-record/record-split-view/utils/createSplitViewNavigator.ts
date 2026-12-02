import { type Navigator } from 'react-router-dom';

import { type PrepareSplitViewNavigation } from '@/object-record/record-split-view/types/PrepareSplitViewNavigation';

export const createSplitViewNavigator = ({
  navigator,
  prepareNavigation,
}: {
  navigator: Navigator;
  prepareNavigation: PrepareSplitViewNavigation;
}): Navigator => {
  const withPaneNavigation =
    (method: 'push' | 'replace'): Navigator['push'] =>
    (to, state, options) => {
      const target = prepareNavigation({ to, state });

      navigator[method](target.to, target.state, options);
    };

  return {
    ...navigator,
    push: withPaneNavigation('push'),
    replace: withPaneNavigation('replace'),
  };
};
