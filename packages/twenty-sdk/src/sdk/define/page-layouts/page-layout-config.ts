import { type PageLayoutManifest } from 'twenty-shared/application';

import { type WithTextConditionalAvailability } from '@/sdk/define/conditional-availability/with-text-conditional-availability.type';

export type PageLayoutConfig =
  WithTextConditionalAvailability<PageLayoutManifest>;
