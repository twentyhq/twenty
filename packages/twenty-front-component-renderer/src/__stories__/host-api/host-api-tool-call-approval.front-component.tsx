import { defineFrontComponent } from 'twenty-sdk/define';
import { useToolCall, useToolCallApproval } from 'twenty-sdk/front-component';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { IconCalendarEvent } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

const HostApiToolCallApprovalFrontComponent = () => {
  const toolCall = useToolCall();
  const { approve, reject, canAnswer, pendingDecision } = useToolCallApproval();

  return (
    <ApprovalCard
      title="Decline booking"
      icon={<IconCalendarEvent size={16} />}
      hint="The guest gets a cancellation email"
      actions={
        <>
          <Button
            size="sm"
            disabled={!canAnswer}
            loading={pendingDecision === 'reject'}
            onClick={() => reject()}
          >
            Keep it
          </Button>
          <Button
            size="sm"
            variant="solid"
            color="danger"
            disabled={!canAnswer}
            loading={pendingDecision === 'approve'}
            onClick={() => approve({ ...toolCall?.input, decision: 'DECLINE' })}
          >
            Decline
          </Button>
        </>
      }
    >
      Intro call with Ada, Tuesday 10:00
    </ApprovalCard>
  );
};

export default defineFrontComponent({
  universalIdentifier: 'fc-host-approval-00000000-0000-0000-0000-000000000030',
  name: 'host-api-tool-call-approval-front-component',
  description: 'Front component drawing a tool approval card',
  component: HostApiToolCallApprovalFrontComponent,
});
