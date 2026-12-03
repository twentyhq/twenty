import { LocalizedLink } from '@/platform/i18n/LocalizedLink';
import { ExternalLink } from '@/ui';

export function MeetPrivacyDocument() {
  return (
    <>
      <p>
        <strong>Effective Date:</strong>
        {' December 3, 2026'}
      </p>

      <p>
        {
          'This notice explains how the Meet app for Twenty, published by Twenty.com PBC, handles the Google user data it accesses. It supplements the '
        }
        <LocalizedLink href="/privacy-policy">
          Twenty Privacy Policy
        </LocalizedLink>
        {' and prevails over it for that data.'}
      </p>

      <h2>Data We Access</h2>

      <p>
        When you connect your Google account to the Meet app, it accesses only
        the data covered by the permissions you grant:
      </p>

      <ul>
        <li>
          <p>
            <strong>Google Meet:</strong>
            {
              ' the conference records and transcripts of the calls you organize.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>Google Docs:</strong>
            {
              ' the name of those calls and their Gemini notes, read from the documents Meet creates.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>Google Drive:</strong>
            {' the recording files Meet creates for those calls.'}
          </p>
        </li>
        <li>
          <p>
            <strong>Google account:</strong>
            {' your email address, to identify the connected account.'}
          </p>
        </li>
      </ul>

      <h2>How We Use It</h2>

      <p>
        We use this data only to provide and improve the features of the Meet
        app that you see in Twenty: saving the transcript, notes and recording
        of your calls as Call Recordings in your workspace, linking each call to
        its calendar event, and summarizing calls that have no Gemini notes.
        Imported calls are visible to the members of your workspace.
      </p>

      <p>
        We do not use Google user data for advertising, marketing, or market
        research, we do not sell it, and we do not use it to develop, improve,
        or train generalized or non-personalized AI and/or ML models.
      </p>

      <p>
        <strong>AI summaries:</strong>
        {
          ' When AI summaries are enabled, the call transcript is sent to an AI model provider acting as our processor, solely to generate the summary shown to you. That provider is not permitted to use it to train its models. Each member can turn AI summaries off for their own calls.'
        }
      </p>

      <h2>Sharing</h2>

      <p>
        We transfer Google user data only to the subprocessors needed to provide
        these features, to comply with applicable law, for security purposes, or
        as part of a merger or acquisition with your explicit prior consent.
      </p>

      <h2>Human Access</h2>

      <p>
        No one at Twenty reads Google user data unless you give us explicit
        permission for specific data (for example, for support), or it is
        necessary for security purposes or to comply with applicable law.
      </p>

      <h2>Storage and Deletion</h2>

      <p>
        Imported data is stored in your workspace. You can disconnect your
        Google account at any time to stop access, and delete imported data from
        your workspace or by contacting us.
      </p>

      <h2>Limited Use</h2>

      <p>
        {
          'The Meet app’s use and transfer to any other app of information received from Google APIs will adhere to the '
        }
        <ExternalLink href="https://developers.google.com/terms/api-services-user-data-policy">
          Google API Services User Data Policy
        </ExternalLink>
        , including the Limited Use requirements.
      </p>

      <h2>Contact Us</h2>

      <p>
        {'If you have any questions about this notice, contact us at '}
        <a href="mailto:privacy@twenty.com">privacy@twenty.com</a>.
      </p>
    </>
  );
}
