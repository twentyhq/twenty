import { registerEnumType } from '@nestjs/graphql';

export enum SettingsFormAiFormType {
  VALIDATION_RULE = 'VALIDATION_RULE',
  FIELD = 'FIELD',
}

registerEnumType(SettingsFormAiFormType, {
  name: 'SettingsFormAiFormType',
});
