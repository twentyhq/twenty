import { type FrontComponentRenderContext } from '@/types/FrontComponentRenderContext';
import { type FrontComponentRuntimeExports } from '@/types/FrontComponentRuntimeExports';

export type FrontComponentIframeExports = FrontComponentRuntimeExports & {
  render: (renderContext: FrontComponentRenderContext) => Promise<void>;
};
