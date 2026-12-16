import { useLingui } from '@lingui/react/macro';
import { CountPager } from 'twenty-ui/components/navigation';

import { AiChatToolCallRequestCard } from '@/ai-chat/tool-calls/components/AiChatToolCallRequestCard';
import { useAiChatRequestSelection } from '@/ai-chat/tool-calls/hooks/useAiChatRequestSelection';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

type AiChatQuestionGroupProps = {
  questions: AiChatToolCallRequest[];
};

export const AiChatQuestionGroup = ({
  questions,
}: AiChatQuestionGroupProps) => {
  const { t } = useLingui();
  const { currentIndex, selectRequest } = useAiChatRequestSelection(questions);

  const pager = (
    <CountPager
      aria-label={t`Question navigation`}
      index={currentIndex}
      count={questions.length}
      onIndexChange={selectRequest}
      positionText={`${currentIndex + 1}/${questions.length}`}
      previousLabel={t`Previous question`}
      nextLabel={t`Next question`}
    />
  );

  return (
    <>
      {questions.map((question, index) => (
        <div key={question.toolCallId} hidden={index !== currentIndex}>
          <AiChatToolCallRequestCard
            request={question}
            questionPager={index === currentIndex ? pager : undefined}
            isFrontComponentActive={false}
          />
        </div>
      ))}
    </>
  );
};
