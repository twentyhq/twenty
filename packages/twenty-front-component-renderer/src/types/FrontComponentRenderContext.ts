import { type FrontComponentExecutionContext } from 'twenty-sdk/front-component';

import { type FrontComponentStorageSnapshots } from '@/types/FrontComponentStorageSnapshots';
import { type SdkClientSources } from '@/types/SdkClientSources';

export type FrontComponentRenderContext = {
  componentUrl: string;
  componentSource: string;
  componentProps?: Record<string, unknown>;
  applicationAccessToken?: string;
  apiUrl?: string;
  functionsBaseUrl?: string;
  sdkClientSources?: SdkClientSources;
  sharedDependenciesSource?: string;
  hostFetchOrigins?: string[];
  applicationVariables?: Record<string, string>;
  initialExecutionContext?: FrontComponentExecutionContext;
  storageSnapshots?: FrontComponentStorageSnapshots;
};
