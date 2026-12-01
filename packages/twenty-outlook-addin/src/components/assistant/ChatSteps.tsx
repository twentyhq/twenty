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

const isFailedStep = (step: ChatToolStep) => step.state === 'output-error';

const getStepLabel = ({
  step,
  isLive,
}: {
  step: ChatToolStep;
  isLive: boolean;
}) => {
  if (isFailedStep(step)) {
    return i18n._('{label} failed', {
      label: getToolStepLabel({
        toolName: step.toolName,
        input: step.input,
        isFinished: false,
      }),
    });
  }

  return getToolStepLabel({
    toolName: step.toolName,
    input: step.input,
    isFinished: isToolStepFinished({ step, isLive }),
  });
};

const getStepIcon = ({
  step,
  isLive,
}: {
  step: ChatToolStep;
  isLive: boolean;
}) => {
  if (isFailedStep(step)) {
    return <IconAlertTriangle size={14} />;
  }

  return isToolStepFinished({ step, isLive }) ? (
    <IconCheck size={14} />
  ) : (
    <Loader />
  );
};

const getStepsSummary = ({
  steps,
  isLive,
}: {
  steps: ChatToolStep[];
  isLive: boolean;
}) => {
  if (steps.length === 1) {
    return getStepLabel({ step: steps[0], isLive });
  }

  const failedCount = steps.filter(isFailedStep).length;

  return failedCount > 0
    ? i18n._('{count} steps, {failedCount} failed', {
        count: steps.length,
        failedCount,
      })
    : i18n._('{count} steps', { count: steps.length });
};

export const ChatSteps = ({ steps, isLive }: ChatStepsProps) => {
  const activeStep = steps.findLast(
    (step) => !isToolStepFinished({ step, isLive }),
  );
  const summary = getStepsSummary({ steps, isLive });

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
          {steps.map((step) => (
            <li
              key={step.toolCallId}
              data-failed={isFailedStep(step) || undefined}
            >
              {getStepIcon({ step, isLive })}
              <span>{getStepLabel({ step, isLive })}</span>
            </li>
          ))}
        </ul>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
};
