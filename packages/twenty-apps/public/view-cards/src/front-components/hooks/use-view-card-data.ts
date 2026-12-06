import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-sdk/utils';

import { type ViewCardData } from 'src/front-components/types/view-card-data.type';
import { fetchViewCardData } from 'src/front-components/utils/fetch-view-card-data.util';

type ViewCardDataState =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'loaded'; data: ViewCardData };

export const useViewCardData = (
  viewId: string | undefined,
): ViewCardDataState => {
  const [state, setState] = useState<ViewCardDataState>({ status: 'loading' });

  useEffect(() => {
    if (!isDefined(viewId)) {
      return;
    }

    let isCancelled = false;

    setState({ status: 'loading' });

    fetchViewCardData(viewId)
      .then((data) => {
        if (!isCancelled) {
          setState(
            isDefined(data)
              ? { status: 'loaded', data }
              : { status: 'unavailable' },
          );
        }
      })
      .catch((error: unknown) => {
        console.error('Could not load the view card', error);

        if (!isCancelled) {
          setState({ status: 'unavailable' });
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [viewId]);

  return state;
};
