import { IconAlertTriangle, IconCheck, IconChevronRight } from 'twenty-ui/icon';
import { Loader } from 'twenty-ui/primitives/feedback';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { type ChatToolStep } from '../../types/ChatPartBlock';
import { getToolStepLabel } from '../../utils/agent-chat/getToolStepLabel';
import { isToolStepFinished } from '../../utils/agent-chat/isToolStepFinished';

type ChatStepsProps = {
  steps: ChatToolStep[];
  isLive: boolean;
};

const getStepLabel = ({
  step,
  isLive,
}: {
  step: ChatToolStep;
  isLive: boolean;
}) =>
  getToolStepLabel({
    toolName: step.toolName,
    input: step.input,
    isFinished: isToolStepFinished({ step, isLive }),
  });

export const ChatSteps = ({ steps, isLive }: ChatStepsProps) => {
  const activeStep = steps.findLast(
    (step) => !isToolStepFinished({ step, isLive }),
  );
  const summary =
    steps.length === 1
      ? getStepLabel({ step: steps[0], isLive })
      : i18n._('{count} steps', { count: steps.length });

  return (
    <Collapsible.Root className="chat-steps">
      <Collapsible.Trigger className="chat-steps-trigger">
        {!isDefined(activeStep) ? (
          <IconChevronRight size={14} className="chat-steps-chevron" />
        ) : (
          <Loader />
        )}
        <span className="chat-steps-summary">
          {!isDefined(activeStep)
            ? summary
            : getStepLabel({ step: activeStep, isLive })}
        </span>
      </Collapsible.Trigger>
      <Collapsible.Panel>
        <ul className="chat-steps-list">
          {steps.map((step) => {
            const isFailed = step.state === 'output-error';

            return (
              <li key={step.toolCallId}>
                {isFailed ? (
                  <IconAlertTriangle size={14} />
                ) : (
                  <IconCheck size={14} />
                )}
                <span>{getStepLabel({ step, isLive })}</span>
              </li>
            );
          })}
        </ul>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
};
