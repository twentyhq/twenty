import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type DnsManagerService } from 'src/engine/core-modules/dns-manager/services/dns-manager.service';

export const mockDnsHostnameDeletion = () =>
  jest
    .spyOn(
      getAppProviderByClassName<DnsManagerService>('DnsManagerService'),
      'deleteHostnameSilently',
    )
    .mockResolvedValue(undefined);
