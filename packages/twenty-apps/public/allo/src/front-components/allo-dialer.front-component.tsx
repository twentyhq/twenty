import { isNonEmptyString, isObject } from '@sniptt/guards';
import { useEffect, useRef, useState } from 'react';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineFrontComponent } from 'twenty-sdk/define';
import {
  AppPath,
  getApplicationVariable,
  navigate,
  unmountFrontComponent,
  useSelectedObjectMetadata,
  useSelectedRecordIds,
} from 'twenty-sdk/front-component';

import { ALLO_APPLICATION_VARIABLE_KEYS } from 'src/constants/allo-application-variables.constant';
import {
  ALLO_DIALER_ORIGIN,
  ALLO_DIALER_URL,
} from 'src/constants/allo-dialer.constant';
import { ALLO_DIALER_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  getPersonPhoneDigits,
  type PersonPhones,
} from 'src/logic-functions/utils/get-person-phone-digits.util';
import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

const CALLING_CODE_MAX_DIGITS = 3;

const DIALER_WIDTH = 360;
const DIALER_HEIGHT = 600;

type DialerMessage = { type: string; payload: Record<string, unknown> };

type CallerPerson = { id: string; name: string };

type PersonNode = PersonPhones & {
  id: string;
  name?: { firstName?: string | null; lastName?: string | null } | null;
};

const PERSON_SELECTION = {
  id: true,
  name: { firstName: true, lastName: true },
  phones: {
    primaryPhoneNumber: true,
    primaryPhoneCallingCode: true,
    additionalPhones: { number: true, callingCode: true },
  },
};

const parseDialerMessage = (event: MessageEvent): DialerMessage | null => {
  const { data } = event;

  if (
    event.origin !== ALLO_DIALER_ORIGIN ||
    !isObject(data) ||
    Reflect.get(data, 'source') !== 'allo-dialer'
  ) {
    return null;
  }

  const type = Reflect.get(data, 'type');
  const payload = Reflect.get(data, 'payload');

  if (!isNonEmptyString(type)) {
    return null;
  }

  return { type, payload: isObject(payload) ? { ...payload } : {} };
};

const readPersonPhoneNumber = async (
  personId: string,
): Promise<string | null> => {
  const { person } = await new CoreApiClient().query({
    person: {
      __args: { filter: { id: { eq: personId } } },
      ...PERSON_SELECTION,
    },
  });
  const [digits] = getPersonPhoneDigits(person ?? {});

  return isNonEmptyString(digits) ? `+${digits}` : null;
};

const findCallerPerson = async (
  phoneNumber: string,
): Promise<CallerPerson | null> => {
  const digits = getPhoneDigits(phoneNumber);
  // Twenty stores the calling code apart from the number.
  const storedNumberCandidates = Array.from(
    { length: CALLING_CODE_MAX_DIGITS + 1 },
    (_, callingCodeLength) => digits.slice(callingCodeLength),
  );
  const { people } = await new CoreApiClient().query({
    people: {
      __args: {
        filter: {
          phones: { primaryPhoneNumber: { in: storedNumberCandidates } },
        },
        first: 10,
      },
      edges: { node: PERSON_SELECTION },
    },
  });
  const caller = people?.edges
    .map((edge: { node: PersonNode }) => edge.node)
    .find((person: PersonNode) =>
      getPersonPhoneDigits(person).includes(digits),
    );

  if (caller === undefined) {
    return null;
  }

  const name = [caller.name?.firstName, caller.name?.lastName]
    .filter(isNonEmptyString)
    .join(' ');

  return { id: caller.id, name: isNonEmptyString(name) ? name : phoneNumber };
};

const headerStyle: React.CSSProperties = {
  alignItems: 'center',
  background: '#171717',
  color: '#ffffff',
  display: 'flex',
  fontFamily: 'Inter, sans-serif',
  fontSize: '13px',
  gap: '8px',
  height: '36px',
  padding: '0 8px 0 12px',
};

const headerButtonStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: '#ffffff',
  cursor: 'pointer',
  fontSize: '13px',
  padding: '4px 8px',
};

const AlloDialer = () => {
  const isLiveCallsEnabled =
    getApplicationVariable(ALLO_APPLICATION_VARIABLE_KEYS.liveCallsEnabled) ===
    'true';
  const selectedRecordIds = useSelectedRecordIds();
  const selectedObjectMetadata = useSelectedObjectMetadata();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const pendingDialRef = useRef<string | null>(null);
  const unconfirmedDialRef = useRef<string | null>(null);
  const isDialerReadyRef = useRef(false);
  const [status, setStatus] = useState('Allo');
  const [isMinimized, setIsMinimized] = useState(false);

  const postToDialer = (type: string, payload: Record<string, unknown>) => {
    iframeRef.current?.contentWindow?.postMessage(
      { source: 'allo-host', type, payload },
      ALLO_DIALER_ORIGIN,
    );
  };

  const flushPendingDial = () => {
    const phoneNumber = pendingDialRef.current;

    if (!isDialerReadyRef.current || phoneNumber === null) {
      return;
    }

    pendingDialRef.current = null;
    unconfirmedDialRef.current = phoneNumber;
    postToDialer('dial', { phone_number: phoneNumber, auto_call: true });
    setStatus(`Calling ${phoneNumber}`);
  };

  const selectedPersonId =
    selectedObjectMetadata?.nameSingular === 'person' &&
    selectedRecordIds.length === 1
      ? selectedRecordIds[0]
      : null;

  useEffect(() => {
    if (!isLiveCallsEnabled || selectedPersonId === null) {
      return;
    }

    let isCancelled = false;

    void readPersonPhoneNumber(selectedPersonId).then((phoneNumber) => {
      if (isCancelled) {
        return;
      }

      if (phoneNumber === null) {
        setStatus('This person has no phone number');

        return;
      }

      pendingDialRef.current = phoneNumber;
      setIsMinimized(false);
      flushPendingDial();
    });

    return () => {
      isCancelled = true;
    };
    // flushPendingDial only reads refs.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [isLiveCallsEnabled, selectedPersonId]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) {
        return;
      }

      const message = parseDialerMessage(event);

      if (message === null) {
        return;
      }

      switch (message.type) {
        case 'ready':
          isDialerReadyRef.current = true;
          setStatus('Dialer ready');
          flushPendingDial();

          return;
        case 'login':
          isDialerReadyRef.current = true;
          setStatus('Signed in to Allo');
          // Allo drops a dial buffered behind its sign-in screen after 60s.
          pendingDialRef.current ??= unconfirmedDialRef.current;
          flushPendingDial();

          return;
        case 'outgoing_call':
          unconfirmedDialRef.current = null;

          return;
        case 'incoming_call': {
          const from = message.payload.from;

          if (!isNonEmptyString(from)) {
            return;
          }

          setIsMinimized(false);
          setStatus(`Incoming call from ${from}`);
          void findCallerPerson(from).then((caller) => {
            if (caller === null) {
              return;
            }

            setStatus(`Incoming call from ${caller.name}`);
            void navigate(AppPath.RecordShowPage, {
              objectNameSingular: 'person',
              objectRecordId: caller.id,
            });
          });

          return;
        }
        case 'call_answered':
          setStatus('On a call');

          return;
        case 'call_ended':
          setStatus('Call ended');

          return;
        case 'dial_blocked':
          setStatus(
            message.payload.reason === 'user_gesture_required'
              ? 'Press call in the dialer once to allow calling'
              : 'Allo could not start the call',
          );

          return;
      }
    };

    window.addEventListener('message', handleMessage);

    return () => window.removeEventListener('message', handleMessage);
    // flushPendingDial only reads refs.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!isLiveCallsEnabled) {
    return (
      <div style={{ ...headerStyle, width: `${DIALER_WIDTH}px` }}>
        Turn on Live calls in the Allo app settings
        <button
          style={headerButtonStyle}
          onClick={() => unmountFrontComponent()}
        >
          Close
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        borderRadius: '8px',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.16)',
        overflow: 'hidden',
        width: `${DIALER_WIDTH}px`,
      }}
    >
      <div style={headerStyle}>
        <span style={{ flex: 1 }}>{status}</span>
        <button
          style={headerButtonStyle}
          onClick={() => setIsMinimized(!isMinimized)}
        >
          {isMinimized ? 'Open' : 'Minimize'}
        </button>
        <button
          style={headerButtonStyle}
          onClick={() => unmountFrontComponent()}
        >
          Close
        </button>
      </div>
      {/* Minimizing only collapses the frame, so a call keeps its audio. */}
      <div
        style={{
          height: isMinimized ? '0px' : `${DIALER_HEIGHT}px`,
          overflow: 'hidden',
        }}
      >
        <iframe
          ref={iframeRef}
          src={ALLO_DIALER_URL}
          allow="microphone; autoplay"
          title="Allo dialer"
          style={{
            border: 'none',
            display: 'block',
            height: `${DIALER_HEIGHT}px`,
            width: '100%',
          }}
        />
      </div>
    </div>
  );
};

export default defineFrontComponent({
  universalIdentifier: ALLO_DIALER_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'allo-dialer',
  description: 'Allo dialer docked in Twenty',
  component: AlloDialer,
  isHeadless: true,
});
