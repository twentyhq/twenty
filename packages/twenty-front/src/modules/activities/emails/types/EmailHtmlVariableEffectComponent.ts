import { type Monaco } from '@monaco-editor/react';
import { type editor } from 'monaco-editor';
import { type FC } from 'react';

export type EmailHtmlVariableEffectComponent = FC<{
  codeEditor: editor.IStandaloneCodeEditor;
  monaco: Monaco;
}>;
