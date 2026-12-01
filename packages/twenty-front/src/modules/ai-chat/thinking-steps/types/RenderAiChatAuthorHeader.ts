import { type ReactNode } from 'react';

export type RenderAiChatAuthorHeader = (options: {
  isWorking: boolean;
  status?: ReactNode;
  renderTimestamp?: (timestamp: ReactNode) => ReactNode;
}) => ReactNode;
