import { getLogicFunctionCodeEditorModelPath } from '@/logic-functions/utils/getLogicFunctionCodeEditorModelPath';

describe('getLogicFunctionCodeEditorModelPath', () => {
  it('creates a file URI for a root filename', () => {
    expect(getLogicFunctionCodeEditorModelPath('index.ts')).toBe(
      'file:///index.ts',
    );
  });

  it('preserves nested directories in the model path', () => {
    expect(
      getLogicFunctionCodeEditorModelPath('src/logic-functions/index.ts'),
    ).toBe('file:///src/logic-functions/index.ts');
  });

  it('encodes spaces, hash characters, and question marks as filename content', () => {
    expect(getLogicFunctionCodeEditorModelPath('src/my file#draft?.ts')).toBe(
      'file:///src/my%20file%23draft%3F.ts',
    );
  });
});
