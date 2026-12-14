import { type FrontComponentRenderContext } from '@/types/FrontComponentRenderContext';
import { type MediaRecorderCapabilities } from '@/types/MediaSession';
import { type ViewportGeometrySnapshot } from '@/types/ViewportGeometrySnapshot';

export type HostToWorkerRenderContext = FrontComponentRenderContext & {
  initialViewportGeometry?: ViewportGeometrySnapshot;
  // isTypeSupported is synchronous, so the worker polyfill answers from this snapshot.
  mediaRecorderCapabilities?: MediaRecorderCapabilities;
};
