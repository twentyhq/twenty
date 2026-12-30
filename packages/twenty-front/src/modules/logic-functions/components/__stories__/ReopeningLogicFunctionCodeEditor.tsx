import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Button } from 'twenty-ui/primitives/input';
import { type CodeEditorProps } from 'twenty-ui/components/code-editor';

import { LogicFunctionCodeEditor } from '@/logic-functions/components/LogicFunctionCodeEditor';
import { type LogicFunctionCodeEditorFile } from '@/logic-functions/types/LogicFunctionCodeEditorFile';

type ReopeningLogicFunctionCodeEditorProps = {
  filePathPrefix: string;
  keepCurrentModel?: boolean;
  beforeMount?: CodeEditorProps['beforeMount'];
  onMount: NonNullable<CodeEditorProps['onMount']>;
  onChange: NonNullable<CodeEditorProps['onChange']>;
};

export const ReopeningLogicFunctionCodeEditor = ({
  filePathPrefix,
  keepCurrentModel,
  beforeMount,
  onMount,
  onChange,
}: ReopeningLogicFunctionCodeEditorProps) => {
  const indexFilePath = `${filePathPrefix}/index.ts`;
  const helperFilePath = `${filePathPrefix}/helper.ts`;
  const [isOpen, setIsOpen] = useState(true);
  const [currentFilePath, setCurrentFilePath] = useState(indexFilePath);
  const [files, setFiles] = useState<LogicFunctionCodeEditorFile[]>([
    {
      path: indexFilePath,
      language: 'typescript',
      content: "export const source = 'initial';",
    },
    {
      path: helperFilePath,
      language: 'typescript',
      content: "export const helper = 'secondary';",
    },
  ]);

  const handleChange: NonNullable<CodeEditorProps['onChange']> = (
    value,
    event,
  ) => {
    onChange(value, event);

    if (!isDefined(value)) {
      return;
    }

    setFiles((currentFiles) =>
      currentFiles.map((file) =>
        file.path === currentFilePath ? { ...file, content: value } : file,
      ),
    );
  };

  const reopenEditor = () => {
    setFiles((currentFiles) =>
      currentFiles.map((file) =>
        file.path === indexFilePath
          ? { ...file, content: "export const source = 'updated';" }
          : file,
      ),
    );
    setCurrentFilePath(indexFilePath);
    setIsOpen(true);
  };

  return (
    <>
      <Button
        onClick={() => setCurrentFilePath(helperFilePath)}
        disabled={!isOpen}
      >
        Select helper file
      </Button>
      <Button onClick={() => setIsOpen(false)} disabled={!isOpen}>
        Close editor
      </Button>
      <Button onClick={reopenEditor} disabled={isOpen}>
        Reopen with updated source
      </Button>
      {isOpen && (
        <LogicFunctionCodeEditor
          currentFilePath={currentFilePath}
          files={files}
          beforeMount={beforeMount}
          onMount={onMount}
          onChange={handleChange}
          keepCurrentModel={keepCurrentModel}
          options={{ occurrencesHighlight: 'off' }}
          variant="borderless"
          height={180}
        />
      )}
    </>
  );
};
