import { type FrontComponentHostCommunicationApi } from '@/types/FrontComponentHostCommunicationApi';
import { type FrontComponentRuntimeExports } from '@/types/FrontComponentRuntimeExports';

// What the worker and iframe threads have in common, so host effects serve both renderers
export type FrontComponentRuntimeThread = {
  imports: FrontComponentRuntimeExports;
  exports: FrontComponentHostCommunicationApi;
};
