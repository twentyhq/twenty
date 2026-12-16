import { Field, InputType, registerEnumType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsEnum,
  IsOptional,
  IsString,
  IsTimeZone,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { MAX_CORE_WORKFLOW_FILTER_RULES } from 'twenty-shared/constants';

export const MAX_CORE_WORKFLOW_FILTER_VALUE_LENGTH = 2000;

export enum CoreWorkflowFilterFieldKey {
  NAME = 'NAME',
  STATUSES = 'STATUSES',
  UPDATED_AT = 'UPDATED_AT',
  IS_SYSTEM = 'IS_SYSTEM',
}

export enum CoreWorkflowFilterOperand {
  CONTAINS = 'CONTAINS',
  DOES_NOT_CONTAIN = 'DOES_NOT_CONTAIN',
  IS = 'IS',
  IS_NOT = 'IS_NOT',
  IS_EMPTY = 'IS_EMPTY',
  IS_NOT_EMPTY = 'IS_NOT_EMPTY',
  IS_BEFORE = 'IS_BEFORE',
  IS_AFTER = 'IS_AFTER',
  IS_BETWEEN = 'IS_BETWEEN',
  IS_IN_PAST = 'IS_IN_PAST',
  IS_IN_FUTURE = 'IS_IN_FUTURE',
  IS_TODAY = 'IS_TODAY',
  IS_RELATIVE = 'IS_RELATIVE',
}

export enum CoreWorkflowFilterLogicalOperator {
  AND = 'AND',
  OR = 'OR',
}

registerEnumType(CoreWorkflowFilterFieldKey, {
  name: 'CoreWorkflowFilterFieldKey',
});

registerEnumType(CoreWorkflowFilterOperand, {
  name: 'CoreWorkflowFilterOperand',
});

registerEnumType(CoreWorkflowFilterLogicalOperator, {
  name: 'CoreWorkflowFilterLogicalOperator',
});

@InputType()
export class CoreWorkflowFilterRuleInput {
  @Field(() => CoreWorkflowFilterFieldKey)
  @IsEnum(CoreWorkflowFilterFieldKey)
  fieldKey: CoreWorkflowFilterFieldKey;

  @Field(() => CoreWorkflowFilterOperand)
  @IsEnum(CoreWorkflowFilterOperand)
  operand: CoreWorkflowFilterOperand;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_CORE_WORKFLOW_FILTER_VALUE_LENGTH)
  value?: string | null;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsTimeZone()
  timezone?: string | null;
}

@InputType()
export class CoreWorkflowFilterInput {
  @Field(() => CoreWorkflowFilterLogicalOperator)
  @IsEnum(CoreWorkflowFilterLogicalOperator)
  logicalOperator: CoreWorkflowFilterLogicalOperator;

  @Field(() => [CoreWorkflowFilterRuleInput])
  @ArrayMaxSize(MAX_CORE_WORKFLOW_FILTER_RULES)
  @ValidateNested({ each: true })
  @Type(() => CoreWorkflowFilterRuleInput)
  rules: CoreWorkflowFilterRuleInput[];
}
