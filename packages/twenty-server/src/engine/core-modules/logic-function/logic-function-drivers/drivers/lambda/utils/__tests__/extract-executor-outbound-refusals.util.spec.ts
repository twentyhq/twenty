import { extractExecutorOutboundRefusals } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/extract-executor-outbound-refusals.util';

const OUTBOUND_REFUSALS = {
  count: 3,
  targets: ['undeclared.example.com', 'a UDP destination'],
};

const toReportLine = (outboundRefusals: unknown) =>
  `TWENTY_EXECUTOR_OUTBOUND_REFUSALS ${JSON.stringify(outboundRefusals)}`;

describe('extractExecutorOutboundRefusals', () => {
  it('leaves logs without a report unchanged', () => {
    expect(extractExecutorOutboundRefusals('first line\nsecond line')).toEqual({
      logs: 'first line\nsecond line',
      outboundRefusals: null,
    });
  });

  it("removes the report from the logs shown to the app's developer", () => {
    expect(
      extractExecutorOutboundRefusals(
        ['first line', toReportLine(OUTBOUND_REFUSALS)].join('\n'),
      ),
    ).toEqual({ logs: 'first line', outboundRefusals: OUTBOUND_REFUSALS });
  });

  it('keeps the last report when the logs carry several', () => {
    expect(
      extractExecutorOutboundRefusals(
        [
          toReportLine({ ...OUTBOUND_REFUSALS, count: 9 }),
          'first line',
          toReportLine(OUTBOUND_REFUSALS),
        ].join('\n'),
      ),
    ).toEqual({ logs: 'first line', outboundRefusals: OUTBOUND_REFUSALS });
  });

  it('drops a report that is not valid', () => {
    expect(
      extractExecutorOutboundRefusals(
        ['first line', toReportLine({ count: -1, targets: [] })].join('\n'),
      ),
    ).toEqual({ logs: 'first line', outboundRefusals: null });
    expect(
      extractExecutorOutboundRefusals(
        'first line\nTWENTY_EXECUTOR_OUTBOUND_REFUSALS {',
      ),
    ).toEqual({ logs: 'first line', outboundRefusals: null });
  });
});
