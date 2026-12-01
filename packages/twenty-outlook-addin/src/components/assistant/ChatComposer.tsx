import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { IconButton } from 'twenty-ui/components/input';
import { IconArrowUp } from 'twenty-ui/icon';
import { Textarea } from 'twenty-ui/primitives/input';

import { i18n } from '../../shared/i18n';

type ChatComposerProps = {
  isDisabled: boolean;
  onSend: (text: string) => Promise<boolean>;
};

export const ChatComposer = ({ isDisabled, onSend }: ChatComposerProps) => {
  const [text, setText] = useState('');
  const canSend = !isDisabled && isNonEmptyString(text.trim());

  const send = () => {
    if (!canSend) {
      return;
    }

    const sentText = text;

    setText('');
    // A message that could not be sent comes back, unless the person already typed another one
    void onSend(sentText).then((isSent) => {
      if (!isSent) {
        setText((currentText) => (currentText === '' ? sentText : currentText));
      }
    });
  };

  return (
    <form
      className="chat-composer"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <Textarea
        aria-label={i18n._('Message')}
        placeholder={i18n._('Ask about this email…')}
        value={text}
        onValueChange={setText}
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            send();
          }
        }}
        rows={1}
        autoResize
        maxRows={6}
      />
      <IconButton
        type="submit"
        variant="solid"
        color="accent"
        size="md"
        aria-label={i18n._('Send')}
        disabled={!canSend}
      >
        <IconArrowUp />
      </IconButton>
    </form>
  );
};
