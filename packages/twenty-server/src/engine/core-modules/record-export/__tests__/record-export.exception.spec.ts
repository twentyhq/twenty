import { RecordExportException } from 'src/engine/core-modules/record-export/record-export.exception';
import { shouldCaptureException } from 'src/engine/utils/global-exception-handler.util';

describe('RecordExportException', () => {
  it.each([
    'INVALID_QUERY',
    'MORPH_TARGET_NOT_FOUND',
    'FORBIDDEN',
    'EXPORT_NOT_FOUND',
    'EXPORT_ALREADY_RUNNING',
    'DOWNLOAD_ALREADY_STARTED',
    'CONNECTION_CLOSED',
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
