import { RecordExportException } from 'src/engine/core-modules/record-export/record-export.exception';
import { shouldCaptureException } from 'src/engine/utils/global-exception-handler.util';

describe('RecordExportException', () => {
  it.each([
    'CONNECTION_CLOSED',
    'EXPORT_ALREADY_RUNNING',
    'FORBIDDEN',
  ] as const)('does not report %s as a server error', (code) => {
    expect(
      shouldCaptureException(new RecordExportException('Export ended', code)),
    ).toBe(false);
  });

  it('reports export infrastructure failures', () => {
    expect(
      shouldCaptureException(
        new RecordExportException('Queue unavailable', 'QUEUE_UNAVAILABLE'),
      ),
    ).toBe(true);
  });
});
