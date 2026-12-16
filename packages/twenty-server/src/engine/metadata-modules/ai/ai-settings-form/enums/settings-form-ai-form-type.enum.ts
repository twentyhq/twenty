import { registerEnumType } from '@nestjs/graphql';

export enum SettingsFormAiFormType {
  VALIDATION_RULE = 'VALIDATION_RULE',
  FIELD = 'FIELD',
  INDEX = 'INDEX',
  OBJECT = 'OBJECT',
}

registerEnumType(SettingsFormAiFormType, {
  name: 'SettingsFormAiFormType',
});
