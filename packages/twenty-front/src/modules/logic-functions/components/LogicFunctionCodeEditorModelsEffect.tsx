import { type editor } from 'monaco-editor';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

type LogicFunctionCodeEditorModelsEffectProps = {
  editor: editor.IStandaloneCodeEditor | undefined;
  ownedModels: editor.ITextModel[];
  keepCurrentModel: boolean;
};

export const LogicFunctionCodeEditorModelsEffect = ({
  editor,
  ownedModels,
  keepCurrentModel,
}: LogicFunctionCodeEditorModelsEffectProps) => {
  useEffect(() => {
    if (!isDefined(editor) || keepCurrentModel) {
      return;
    }

    const subscription = editor.onDidDispose(() => {
      for (const model of ownedModels) {
        if (!model.isDisposed()) {
          model.dispose();
        }
      }
    });

    return () => subscription.dispose();
  }, [editor, ownedModels, keepCurrentModel]);

  return null;
};
