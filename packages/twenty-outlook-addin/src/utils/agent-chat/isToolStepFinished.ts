import { type ChatToolStep } from '../../types/ChatPartBlock';

export const isToolStepFinished = ({
  step,
  isLive,
}: {
  step: Pick<ChatToolStep, 'state'>;
  isLive: boolean;
}) => !isLive || step.state.startsWith('output-');
