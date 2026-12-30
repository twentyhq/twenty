import { extractExecutorSocketUsage } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/extract-executor-socket-usage.util';

const SOCKET_USAGE = {
  rawTcpConnections: 2,
  rawTcpPorts: [25, 5432],
  udpSends: 1,
  dnsQueries: 0,
};

const toSocketUsageLine = (socketUsage: unknown) =>
  `TWENTY_EXECUTOR_SOCKET_USAGE ${JSON.stringify(socketUsage)}`;

describe('extractExecutorSocketUsage', () => {
  it('leaves logs without a report unchanged', () => {
    expect(extractExecutorSocketUsage('first line\nsecond line')).toEqual({
      logs: 'first line\nsecond line',
      socketUsage: null,
    });
  });

  it("removes the report from the logs shown to the app's developer", () => {
    expect(
      extractExecutorSocketUsage(
        `first line\n${toSocketUsageLine(SOCKET_USAGE)}`,
      ),
    ).toEqual({ logs: 'first line', socketUsage: SOCKET_USAGE });
  });

  it('keeps the last report when the logs carry several', () => {
    expect(
      extractExecutorSocketUsage(
        [
          toSocketUsageLine({ ...SOCKET_USAGE, udpSends: 9 }),
          'first line',
          toSocketUsageLine(SOCKET_USAGE),
        ].join('\n'),
      ),
    ).toEqual({ logs: 'first line', socketUsage: SOCKET_USAGE });
  });

  it('drops a report that is not valid', () => {
    expect(
      extractExecutorSocketUsage(
        `first line\n${toSocketUsageLine({ rawTcpConnections: -1 })}\nTWENTY_EXECUTOR_SOCKET_USAGE {`,
      ),
    ).toEqual({ logs: 'first line', socketUsage: null });
  });
});
