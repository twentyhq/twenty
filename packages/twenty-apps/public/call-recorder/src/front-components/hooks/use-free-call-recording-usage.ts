import { useEffect, useState } from 'react';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { type FreeCallRecordingUsage } from 'src/front-components/types/free-call-recording-usage.type';
import { fetchFreeCallRecordingUsage } from 'src/front-components/utils/fetch-free-call-recording-usage.util';

export const useFreeCallRecordingUsage = ():
  | FreeCallRecordingUsage
  | undefined => {
  const [usage, setUsage] = useState<FreeCallRecordingUsage>();

  useEffect(() => {
    fetchFreeCallRecordingUsage({
      metadataClient: new MetadataApiClient(),
      now: new Date(),
    })
      .then(setUsage)
      .catch((error: unknown) =>
        console.error(
          `[call-recorder] could not load free call recording minutes: ${error instanceof Error ? error.message : String(error)}`,
        ),
      );
  }, []);

  return usage;
};
