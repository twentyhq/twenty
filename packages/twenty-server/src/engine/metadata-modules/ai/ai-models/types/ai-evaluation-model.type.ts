import {
  type Experimental_DecisionAnswer,
  type Experimental_DecisionModel,
  type Experimental_DecisionQuestion,
  type Experimental_DecisionState,
} from 'ai';
import { type AiEvaluationQuestionType } from 'twenty-shared/ai';

// aliases, not copies: an SDK spec change breaks the build here; they keep the experimental prefix out of engine code

export type AiEvaluationModel = Exclude<Experimental_DecisionModel, string>;

// narrowed to the question types model configs can declare, so a new SDK type stays out until it is supported
export type AiEvaluationModelQuestion = Extract<
  Experimental_DecisionQuestion,
  { type: AiEvaluationQuestionType }
>;

// distributes over the question union, so this is every answer shape, not one
export type AiEvaluationModelAnswer =
  Experimental_DecisionAnswer<AiEvaluationModelQuestion>;

export type AiEvaluationModelInput = Experimental_DecisionState;
