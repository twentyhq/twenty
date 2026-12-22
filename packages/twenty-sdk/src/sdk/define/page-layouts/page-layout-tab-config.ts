import { type PageLayoutTabManifest } from 'twenty-shared/application';

import { type WithTextConditionalAvailability } from '@/sdk/define/conditional-availability/with-text-conditional-availability.type';

export type PageLayoutTabConfig = Omit<
  WithTextConditionalAvailability<PageLayoutTabManifest>,
  'pageLayoutUniversalIdentifier'
> & {
  pageLayoutUniversalIdentifier: string;
};
