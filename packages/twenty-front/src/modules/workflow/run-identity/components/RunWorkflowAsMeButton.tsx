import { useLingui } from '@lingui/react/macro';
import { useToast } from 'twenty-ui/components/feedback';
import { Button } from 'twenty-ui/primitives/input';

import { useRunCoreWorkflowsAsMe } from '@/workflow/run-identity/hooks/useRunCoreWorkflowsAsMe';
import { logError } from '~/utils/logError';

type RunWorkflowAsMeButtonProps = {
  coreWorkflowId: string;
};

export const RunWorkflowAsMeButton = ({
  coreWorkflowId,
}: RunWorkflowAsMeButtonProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { runCoreWorkflowsAsMe, isChangingRunIdentity } =
    useRunCoreWorkflowsAsMe();

  const handleClick = async () => {
    try {
      await runCoreWorkflowsAsMe([coreWorkflowId]);
      enqueueToast({
        status: 'success',
        children: t`This workflow now runs as you`,
      });
    } catch (error) {
      logError(error);
      enqueueToast({
        status: 'error',
        children: t`Could not change who this workflow runs as`,
      });
    }
  };

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={isChangingRunIdentity}
      onClick={handleClick}
    >
      {t`Run as me`}
    </Button>
  );
};
