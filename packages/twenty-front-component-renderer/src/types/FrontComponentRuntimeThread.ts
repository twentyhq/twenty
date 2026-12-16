import { type FrontComponentHostCommunicationApi } from '@/types/FrontComponentHostCommunicationApi';
import { type FrontComponentRuntimeExports } from '@/types/FrontComponentRuntimeExports';

export type FrontComponentRuntimeThread = {
  imports: FrontComponentRuntimeExports;
  exports: FrontComponentHostCommunicationApi;
};
