import { describe, expect, it } from 'vitest';

import { buildGoogleChatRefusedFilesText } from 'src/logic-functions/utils/build-google-chat-refused-files-text';

describe('telling a member which files could not be read', () => {
  it('names a single file and why it was refused', () => {
    expect(
      buildGoogleChatRefusedFilesText([
        { fileName: 'big.pdf', reason: 'TOO_LARGE' },
      ]),
    ).toBe(
      'I could not read a file you sent:\n- `big.pdf`: the file is larger than 10 MB.',
    );
  });

  it('lists every refused file with its own reason', () => {
    expect(
      buildGoogleChatRefusedFilesText([
        { fileName: 'Forecast', reason: 'DRIVE_FILE' },
        { fileName: 'data.csv', reason: 'UNSUPPORTED_TYPE' },
      ]).split('\n'),
    ).toEqual([
      'I could not read some of the files you sent:',
      '- `Forecast`: Google Drive files cannot be read. Upload the file to the chat instead.',
      '- `data.csv`: only PDF, PNG, JPEG, GIF and WebP files can be read.',
    ]);
  });
});
