import { type LogicFunctionCodeEditorFile } from '@/logic-functions/types/LogicFunctionCodeEditorFile';
import { getLogicFunctionCodeEditorModelPath } from '@/logic-functions/utils/getLogicFunctionCodeEditorModelPath';
import { type Monaco } from '@monaco-editor/react';
import { type editor } from 'monaco-editor';
import { isDefined } from 'twenty-shared/utils';

export const createLogicFunctionCodeEditorModels = ({
  monaco,
  files,
}: {
  monaco: Monaco;
  files: LogicFunctionCodeEditorFile[];
}): editor.ITextModel[] => {
  const ownedModels: editor.ITextModel[] = [];

  for (const file of files) {
    const modelUri = monaco.Uri.parse(
      getLogicFunctionCodeEditorModelPath(file.path),
    );

    if (isDefined(monaco.editor.getModel(modelUri))) {
      continue;
    }

    ownedModels.push(
      monaco.editor.createModel(file.content, file.language, modelUri),
    );
  }

  return ownedModels;
};
