import { LocalizedLink } from '@/platform/i18n/LocalizedLink';
import { ExternalLink } from '@/ui';

export function GoogleUserDataDocument() {
  return (
    <>
      <p>
        <strong>Effective Date:</strong>
        {' December 3, 2026'}
      </p>

      <p>
        This page explains how Twenty.com PBC (“<strong>Twenty</strong>”)
        handles the information it receives from Google APIs on Twenty Cloud
        when you sign in with Google or connect a Google account (“
        <strong>Google user data</strong>”). It is part of our{' '}
        <LocalizedLink href="/privacy-policy">Privacy Policy</LocalizedLink> and
        prevails over it for Google user data.
      </p>

      <p>
        <strong>
          Twenty uses Google user data obtained through Google APIs solely to
          provide or improve user-facing features of the Service.
        </strong>{' '}
        Twenty’s use and transfer of information received from Google APIs to
        any other app will adhere to the{' '}
        <ExternalLink href="https://developers.google.com/terms/api-services-user-data-policy">
          Google API Services User Data Policy
        </ExternalLink>
        , including the Limited Use requirements.
      </p>

      <p>
        We only access Google user data after you grant permission on Google’s
        consent screen, and only for the features you choose to use. If you use
        Twenty on a self-hosted server, the operator of that server connects it
        to their own Google Cloud project and is responsible for the Google user
        data it accesses.
      </p>

      <h2>Sign in with Google</h2>

      <ul>
        <li>
          <p>
            <strong>Data we access:</strong>
            {' your email address, name, and profile picture.'}
          </p>
        </li>
        <li>
          <p>
            <strong>How we use it:</strong>
            {
              ' to create and authenticate your Twenty account. Signing in with Google does not store any Google access token.'
            }
          </p>
        </li>
      </ul>

      <h2>Email (Gmail)</h2>

      <p>
        This section applies when you connect a Google account to Twenty to sync
        your email.
      </p>

      <ul>
        <li>
          <p>
            <strong>Data we access:</strong>
            {
              ' the email addresses of the connected account and its emails: senders and recipients, subject, text body, date, conversation thread, labels, and the name, type, and size of attachments. Attachment contents are not copied to Twenty; they are retrieved from Gmail when a user opens them.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>How we use it:</strong>
            {
              ' to show your emails in Twenty alongside the people, companies, and other records they relate to, and to create contacts and companies from the people you exchange with, where you have enabled it.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>Actions on your behalf:</strong>
            {
              ' Twenty sends emails and creates drafts in your Gmail account only when you ask it to, for example by sending an email from a record or through a workflow you set up.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>Visibility in your workspace:</strong>
            {
              ' you choose whether other members of your workspace see the full content of your synced emails, only their subject, or only their metadata.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>Deletion:</strong>
            {
              ' disconnecting the account stops the sync and deletes its access and refresh tokens from Twenty; the emails already synced remain in your workspace. Deleting the account and its synced data permanently deletes the account, its tokens, and the emails synced from it, except those also synced from another connected account.'
            }
          </p>
        </li>
      </ul>

      <h2>Calendar (Google Calendar)</h2>

      <p>
        This section applies when you connect a Google account to Twenty to sync
        your calendar.
      </p>

      <ul>
        <li>
          <p>
            <strong>Data we access:</strong>
            {
              ' your events: title, description, location, start and end time, conference link, and participants with their response status.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>How we use it:</strong>
            {
              ' to show your events in Twenty alongside the people, companies, and other records they relate to, and to create contacts and companies from their participants, where you have enabled it.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>Actions on your behalf:</strong>
            {
              ' Twenty creates an event in your Google Calendar only when you create one from Twenty.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>Visibility in your workspace:</strong>
            {
              ' you choose whether other members of your workspace see the full content of your synced events or only their metadata.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>Deletion:</strong>
            {
              ' disconnecting the account stops the sync and deletes its access and refresh tokens from Twenty; the events already synced remain in your workspace. Deleting the account and its synced data permanently deletes the account, its tokens, and the events synced from it, except those also synced from another connected account.'
            }
          </p>
        </li>
      </ul>

      <h2>Meet (Google Meet)</h2>

      <p>
        This section applies when you install the Meet app and connect a Google
        account to it.
      </p>

      <ul>
        <li>
          <p>
            <strong>Data we access:</strong>
            {
              ' the name and email address of the connected account and, for the meetings you organize, read-only access to conference records, transcripts, the notes that Gemini writes in Google Docs, and the recording files that Meet saves in Google Drive. Twenty does not access any other document or file in your Google Docs or Google Drive.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>How we use it:</strong>
            {
              ' to save the transcript, notes, and recording of your calls as call recordings in your workspace, to link each call to its calendar event, to summarize calls that have no Gemini notes, and to show which Google account is connected.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>AI summaries:</strong>
            {
              ' when a call has a transcript but no Gemini notes, the transcript is sent to the AI model provider configured for your workspace, solely to generate the summary shown to you in Twenty. Each user can turn AI summaries off for their own calls in the Meet app’s settings.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>Visibility in your workspace:</strong>
            {
              ' imported calls are visible to the members of your workspace, according to its permission settings.'
            }
          </p>
        </li>
        <li>
          <p>
            <strong>Deletion:</strong>
            {
              ' disconnecting the account stops the import. Call recordings already imported are records of your workspace: they remain after you disconnect and can be deleted from Twenty at any time.'
            }
          </p>
        </li>
      </ul>

      <h2>Limits on Use</h2>

      <p>
        Google user data is not used for advertising, including retargeting,
        personalized, or interest-based advertising, for marketing, for
        profiling for advertising purposes, to determine creditworthiness or for
        lending purposes, or for any unrelated business purpose. Twenty does not
        sell Google user data and does not transfer it to advertising platforms,
        data brokers, or information resellers.
      </p>

      <p>
        Twenty does not use Google user data to develop, improve, or train
        generalized or non-personalized artificial intelligence or machine
        learning models, and does not transfer it to any third party for that
        purpose. When you or your workspace use an AI feature on Google user
        data, for example an AI agent that reads a record, the content needed
        for that request is sent to the AI model provider configured for your
        workspace, solely to generate the result shown to you in Twenty.
      </p>

      <h2>Sharing</h2>

      <p>We do not transfer Google user data to third parties, except:</p>

      <ul>
        <li>
          <p>
            to the service providers that host and operate the Service on our
            behalf, and to the AI model provider used for an AI feature as
            described above, in each case only as needed to provide or improve
            the user-facing features of the Service. Our subprocessors are
            listed in our{' '}
            <ExternalLink href="https://trust.twenty.com/">
              Trust Center
            </ExternalLink>
            ;
          </p>
        </li>
        <li>
          <p>
            to third parties that you or your workspace direct us to send it to,
            for example through an integration, a workflow, a webhook, or our
            API;
          </p>
        </li>
        <li>
          <p>
            where necessary for security purposes, such as investigating abuse;
          </p>
        </li>
        <li>
          <p>to comply with applicable laws; or</p>
        </li>
        <li>
          <p>
            as part of a merger, acquisition, or sale of assets, only after
            obtaining your explicit prior consent.
          </p>
        </li>
      </ul>

      <h2>Human Access</h2>

      <p>
        Twenty personnel do not read Google user data unless (a) we have your
        affirmative agreement to view specific data, for example when you ask
        our support team to investigate an issue in your workspace; (b) it is
        necessary for security purposes, such as investigating a bug or abuse;
        (c) it is necessary to comply with applicable law; or (d) the data has
        been aggregated and anonymized and is used for internal operations in
        accordance with applicable law.
      </p>

      <p>
        A limited number of authorized Twenty personnel have the technical means
        to access workspace data: while the “Allow Support Team Access” setting
        is enabled for a workspace, our support team can sign in to it as one of
        its members, and designated administrators can export a workspace’s
        data. These means are used only in the cases listed above, and each use
        is logged. Workspace administrators can turn off our support team’s
        ability to sign in to their workspace at any time in the Service’s
        settings.
      </p>

      <h2>Storage, Retention, and Deletion</h2>

      <p>
        Google user data is stored in your workspace on the infrastructure
        described in our{' '}
        <LocalizedLink href="/privacy-policy">Privacy Policy</LocalizedLink> and
        is encrypted in transit and at rest. The Google access and refresh
        tokens that let Twenty sync your account are stored encrypted.
      </p>

      <p>
        We keep Google user data in your workspace until you delete it or your
        workspace is deleted. Each section above explains how to stop access and
        delete the data of that feature. Deleting your workspace deletes all
        Google user data it contains, as described in the Data Retention section
        of our Privacy Policy.
      </p>

      <p>
        {
          'Disconnecting or deleting a Google account in Twenty removes the tokens Twenty holds, but Twenty may remain listed among the apps with access to your Google Account. You can remove that access at any time from your '
        }
        <ExternalLink href="https://myaccount.google.com/connections">
          Google Account settings
        </ExternalLink>
        {', and you can ask us to delete your Google user data by writing to '}
        <a href="mailto:privacy@twenty.com">privacy@twenty.com</a>.
      </p>
    </>
  );
}
