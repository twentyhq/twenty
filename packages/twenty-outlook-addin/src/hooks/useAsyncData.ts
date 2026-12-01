import { useEffect, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type AsyncData } from '../types/AsyncData';
import { getErrorMessage } from '../utils/getErrorMessage';

export const useAsyncData = <TData>({
  key,
  load,
}: {
  key: string | null;
  load: () => Promise<TData>;
}): AsyncData<TData> | null => {
  const [state, setState] = useState<{
    key: string;
    data: AsyncData<TData>;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const loadRef = useRef(load);

  loadRef.current = load;

  useEffect(() => {
    if (!isDefined(key)) {
      setState(null);

      return;
    }

    let isCurrent = true;

    setState({ key, data: { status: 'loading' } });

    loadRef
      .current()
      .then((data) => {
        if (isCurrent) {
          setState({ key, data: { status: 'loaded', data } });
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setState({
            key,
            data: {
              status: 'failed',
              errorMessage: getErrorMessage(error),
              retry: () => setAttempt((currentAttempt) => currentAttempt + 1),
            },
          });
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [key, attempt]);

  if (!isDefined(key)) {
    return null;
  }

  return state?.key === key ? state.data : { status: 'loading' };
};
