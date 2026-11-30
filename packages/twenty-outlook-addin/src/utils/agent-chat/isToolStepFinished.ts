import { type ChatToolStep } from '../../types/ChatPartBlock';

export const isToolStepFinished = (step: ChatToolStep, isLive: boolean) =>
  !isLive || step.state.startsWith('output-');
