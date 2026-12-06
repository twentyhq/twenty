import { useState } from 'react';
import {
  type RequestFormField,
  type RequestFormToolResult,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AgentFormCardContent } from '@/ai-chat/tool-calls/components/AgentFormCardContent';
import { useAnswerAiChatToolCall } from '@/ai-chat/tool-calls/hooks/useAnswerAiChatToolCall';

type AgentFormCardProps = {
  toolCallId: string;
  fields: RequestFormField[];
};

export const AgentFormCard = ({ toolCallId, fields }: AgentFormCardProps) => {
  const { answerAiChatToolCall } = useAnswerAiChatToolCall();
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);

    const isAnswered = await answerAiChatToolCall({
      toolCallId,
      response: values,
      optimisticToolOutput: {
        success: true,
        result: { status: 'answered', values } satisfies RequestFormToolResult,
      },
    });

    if (!isAnswered) {
      setIsSubmitting(false);
    }
  };

  return (
    <AgentFormCardContent
      fields={fields}
      values={values}
      isSubmitting={isSubmitting}
      isSubmitDisabled={isDefined(error)}
      onFieldChange={({ fieldName, value }) =>
        setValues((previousValues) => ({
          ...previousValues,
          [fieldName]: value,
        }))
      }
      onError={setError}
      onSubmit={() => void submit()}
    />
  );
};
