import { type PointerEvent, type ReactNode } from 'react';

export type ApprovalCardHeaderDragProps = {
  isGrabbed?: boolean;
  disabled?: boolean;
  onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  children: ReactNode;
};
