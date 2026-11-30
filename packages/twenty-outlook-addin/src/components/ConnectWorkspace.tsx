import { useState } from 'react';
import { MainButton } from 'twenty-ui/components/input';
import { IconArrowUpRight } from 'twenty-ui/icon';
import { Field, Input } from 'twenty-ui/primitives/input';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../shared/i18n';
import { doNotTranslate } from '../shared/utils/doNotTranslate';

type ConnectWorkspaceProps = {
  isConnecting: boolean;
  errorMessage: string | null;
  onConnect: (workspaceUrl: string) => void;
};

export const ConnectWorkspace = ({
  isConnecting,
  errorMessage,
  onConnect,
}: ConnectWorkspaceProps) => {
  const [workspaceUrl, setWorkspaceUrl] = useState('');

  return (
    <section className="connect-workspace">
      <img
        className="connect-workspace-logo"
        src="/assets/icon-64.png"
        alt=""
      />
      <h1>{i18n._('Connect your workspace')}</h1>
      <p className="muted">
        {i18n._('Enter your Twenty workspace URL, then sign in.')}
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onConnect(workspaceUrl);
        }}
      >
        <Field.Root>
          <Input
            aria-label={i18n._('Workspace URL')}
            value={workspaceUrl}
            onChange={(event) => setWorkspaceUrl(event.target.value)}
            placeholder={doNotTranslate('your-workspace.twenty.com')}
            type="text"
            inputMode="url"
            autoComplete="url"
            required
          />
        </Field.Root>
        <MainButton
          fullWidth
          type="submit"
          disabled={isConnecting}
          startIcon={<IconArrowUpRight />}
        >
          {isConnecting
            ? i18n._('Waiting for sign-in…')
            : i18n._('Connect to Twenty')}
        </MainButton>
      </form>
      {isDefined(errorMessage) && (
        <p className="error-message" role="alert">
          {errorMessage}
        </p>
      )}
    </section>
  );
};
