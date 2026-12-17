import { CommonQueryRunnerExceptionCode } from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { assertFieldIsDefinedOnCreationOrThrow } from 'src/modules/call/query-hooks/utils/assert-field-is-defined-on-creation-or-throw.util';

const assertDirection = (records: Record<string, unknown>[]) => () =>
  assertFieldIsDefinedOnCreationOrThrow({
    objectName: 'call',
    fieldName: 'direction',
    records,
  });

describe('assertFieldIsDefinedOnCreationOrThrow', () => {
  it('accepts records that all carry the field', () => {
    expect(
      assertDirection([{ direction: 'INBOUND' }, { direction: 'OUTBOUND' }]),
    ).not.toThrow();
  });

  it.each([
    ['omitted', {}],
    ['undefined', { direction: undefined }],
    ['null', { direction: null }],
  ])('rejects a batch where one record has the field %s', (_case, record) => {
    expect(assertDirection([{ direction: 'INBOUND' }, record])).toThrow(
      expect.objectContaining({
        code: CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
        message:
          'Field "direction" is required when creating or upserting a call record.',
      }),
    );
  });
});
