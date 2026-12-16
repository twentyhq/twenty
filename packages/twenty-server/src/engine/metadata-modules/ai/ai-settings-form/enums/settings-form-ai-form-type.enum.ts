import { registerEnumType } from '@nestjs/graphql';

export enum SettingsFormAiFormType {
  VALIDATION_RULE = 'VALIDATION_RULE',
  WEBHOOK = 'WEBHOOK',
  FIELD = 'FIELD',
  INDEX = 'INDEX',
  OBJECT = 'OBJECT',
  ROLE = 'ROLE',
  SKILL = 'SKILL',
}

registerEnumType(SettingsFormAiFormType, {
  name: 'SettingsFormAiFormType',
});
