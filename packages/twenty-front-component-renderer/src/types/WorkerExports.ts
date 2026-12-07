import { type RemoteConnection } from '@remote-dom/core/elements';

import { type CapturedPointerEventUpdate } from '@/types/CapturedPointerEventUpdate';
import { type FocusUpdate } from '@/types/FocusUpdate';
import { type FrontComponentRuntimeExports } from '@/types/FrontComponentRuntimeExports';
import { type GeometryUpdateBatch } from '@/types/GeometryUpdateBatch';
import { type HostToWorkerRenderContext } from '@/types/HostToWorkerRenderContext';
import { type MediaSessionEventBatch } from '@/types/MediaSession';
import { type OutsidePressEventData } from '@/types/OutsidePressEventData';
import { type SerializedEventData } from '@/types/SerializedEventData';

export type WorkerExports = FrontComponentRuntimeExports & {
  render: (
    connection: RemoteConnection,
    context: HostToWorkerRenderContext,
  ) => Promise<void>;
  pushGeometryUpdates: (batch: GeometryUpdateBatch) => Promise<void>;
  pushFocusUpdate: (update: FocusUpdate) => Promise<void>;
  pushCapturedPointerEvent: (
    update: CapturedPointerEventUpdate,
  ) => Promise<void>;
  pushOutsidePressEvent: (eventData: OutsidePressEventData) => Promise<void>;
  pushOwnedPressEvent: (eventData: SerializedEventData) => Promise<void>;
  pushMediaSessionEvents: (batch: MediaSessionEventBatch) => Promise<void>;
};
