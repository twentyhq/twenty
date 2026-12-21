import { useEffect, useState } from 'react';

import { fetchFreeCallRecordingUsage } from 'src/front-components/utils/fetch-free-call-recording-usage.util';
import { type FreeCallRecordingUsage } from 'src/logic-functions/types/free-call-recording-usage.type';

export const useFreeCallRecordingUsage = ():
  | FreeCallRecordingUsage
  | undefined => {
  const [usage, setUsage] = useState<FreeCallRecordingUsage>();

  useEffect(() => {
    fetchFreeCallRecordingUsage()
      .then(setUsage)
      .catch((error: unknown) =>
        console.error(
          `[call-recorder] could not load free call recording minutes: ${error instanceof Error ? error.message : String(error)}`,
        ),
      );
  }, []);

  return usage;
};
