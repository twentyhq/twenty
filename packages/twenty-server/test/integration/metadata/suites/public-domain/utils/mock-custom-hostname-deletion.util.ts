import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type CustomHostnameService } from 'src/engine/core-modules/custom-hostname/services/custom-hostname.service';

export const mockCustomHostnameDeletion = () =>
  jest
    .spyOn(
      getAppProviderByClassName<CustomHostnameService>('CustomHostnameService'),
      'deleteHostnameSilently',
    )
    .mockResolvedValue(undefined);
