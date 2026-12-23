import { isOutputSchemaPersisted } from '@/workflow/workflow-schema/utils/is-output-schema-persisted';

describe('isOutputSchemaPersisted', () => {
  it.each([
    ['CODE', true],
    ['HTTP_REQUEST', true],
    ['AI_AGENT', true],
    ['WEBHOOK', true],
    ['ITERATOR', true],
    ['LOGIC_FUNCTION', true],
    ['APP_EVENT', true],
    ['DATABASE_EVENT', false],
    ['CREATE_RECORD', false],
    ['FIND_RECORDS', false],
    ['SEND_EMAIL', false],
  ])('on %s: %s', (stepType, expected) => {
    expect(isOutputSchemaPersisted(stepType)).toBe(expected);
  });
});
