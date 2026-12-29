import { useLingui } from '@lingui/react/macro';
import { CodeEditor } from 'twenty-ui/components/code-editor';
import { Field } from 'twenty-ui/primitives/input';

import { useBuildTriggerSamplePayload } from '@/triggers/hooks/useBuildTriggerSamplePayload';
import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { getTriggerSampleInputHint } from '@/triggers/utils/getTriggerSampleInputHint';
import { InputLabel } from '@/ui/input/components/internal/InputLabel/InputLabel';

type TriggerSampleInputProps = {
  settings: TriggerSettings;
};

export const TriggerSampleInput = ({ settings }: TriggerSampleInputProps) => {
  const { t } = useLingui();
  const { buildTriggerSamplePayload } = useBuildTriggerSamplePayload();

  return (
    <div>
      <InputLabel>{t`Sample input`}</InputLabel>
      <CodeEditor
        value={JSON.stringify(buildTriggerSamplePayload(settings), null, 2)}
        language="json"
        height={140}
        options={{ readOnly: true }}
      />
      <Field.Description>
        {getTriggerSampleInputHint(settings)}
      </Field.Description>
    </div>
  );
};
