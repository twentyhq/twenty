# Google Chat app setup

This guide is for the admin of a Twenty server. It creates the Google Chat app
that every workspace of the server shares. Workspace admins then connect their
own Google Workspace organization from the app settings, as the
[README](./README.md) describes.

You need a Google Workspace Business or Enterprise account that can create
Google Cloud projects. A personal Google account cannot build a Chat app.

## 1. Create the Google Cloud project

1. In the [Google Cloud console](https://console.cloud.google.com), create a
   project and note its **project number** (not the project ID).
2. Enable the **Google Chat API** for the project.
3. Create a service account in the project. It needs no role.
4. Create a JSON key for the service account and download it.

## 2. Set the server variables

In Twenty, open the admin panel, then the Google Chat application, and set:

| Variable | Value |
| --- | --- |
| `GOOGLE_CHAT_PROJECT_NUMBER` | The project number |
| `GOOGLE_CHAT_SERVICE_ACCOUNT_KEY` | The whole content of the JSON key file |

The key is a secret. Twenty uses it only to send the app's replies, with the
`chat.bot` scope.

## 3. Configure the Chat app

Install the Google Chat app in a workspace, open its settings and copy the
**endpoint URL** shown at the bottom of the organizations section (members
with the roles permission see it). The URL has to be reachable from the internet
over HTTPS.

In the Google Cloud console, open the Google Chat API, then **Configuration**:

1. Set the app name, avatar and description.
2. Under **Interactive features**, enable them and turn on **Join spaces and
   group conversations** if members should be able to mention the app in
   spaces.
3. Under **Connection settings**, choose **HTTP endpoint URL**. Under
   **Triggers**, keep **Use a common HTTP endpoint URL for all triggers** and
   paste the endpoint URL.
4. Under **Visibility**, choose who can find the app.
5. Set **Markup syntax** to **Markdown**. A Chat app created before Google
   added this setting is on **Chat**. The app writes its answers in standard
   Markdown, and its bold text, links and tables do not render with the Chat
   syntax.
6. Save.

Twenty accepts an event only when it carries a token Google signed for this
exact endpoint URL and for the service agent of this project number. If the
public URL of the server changes, update the endpoint URL in the
configuration.

## 4. Choose who can use it

- **Your own organization.** The visibility setting of step 3 is enough. No
  review by Google is needed.
- **Other organizations.** The app has to be published on the Google Workspace
  Marketplace, publicly, which goes through Google's review. An admin of each
  organization then installs it, and a Twenty workspace connects that
  organization with a connect code.

## 5. Check it works

1. In the app settings in Twenty, create a connect code.
2. In Google Chat, find the app, open a direct message and send
   `connect` followed by the code.
3. Ask it a question.

## 6. Preview record links

Optional. With this, a link to a person, company or opportunity pasted in a
space the app is in gets a card with a button that opens the record. Google only tells the app about
links whose host you list here, so nothing is previewed until you do.

In the Google Cloud console, open the project of the Chat app, search for
**Google Chat API**, open it, then **Manage**, then **Configuration**:

1. Under **Link previews**, click **Add URL pattern**.
2. In **Host pattern**, enter the host your workspaces are opened on, without
   `https://`. See the table below.
3. In **Path prefix**, enter `object/`.
4. Click **Done**, repeat for each other host, then click **Save**.

| Your workspaces are on | Host pattern |
| --- | --- |
| One host, such as `crm.example.com` | `crm.example.com` |
| Subdomains of your server, such as `acme.example.com` | `*.example.com` |
| Twenty cloud | `*.twenty.com` |
| A custom domain of a workspace | That domain, one pattern each |

Limits set by Google:

- A Chat app has at most 5 URL patterns. A server with subdomains needs one,
  so that leaves room for four custom domains. Links on other custom domains
  are not previewed.
- Only `https://` links are previewed.
- The app has to be in the space, so **Join spaces and group conversations**
  of step 3 has to be on.
- The card is a reply of the app in the thread. Google only lets an app attach
  a card to the message of the member in its immediate answer to the event,
  and Twenty answers after routing the event to the workspace.

A pattern only decides which links Google reports. Twenty still checks every
link against the URL of the workspace connected to the organization of the
sender, and the card never shows a field of the record.

## Troubleshooting

- **"Not responding" in Google Chat.** The endpoint URL is wrong or not
  reachable, the Twenty server is older than this app needs, the project
  number does not match the project of the Chat app, or a server variable is
  missing or `GOOGLE_CHAT_SERVICE_ACCOUNT_KEY` is not the whole JSON key file.
  The app settings in Twenty say when the variables are missing or unreadable.
- **The app is silent.** Google refuses the service account key, for example
  a deleted key, or the Chat API is not enabled for the project of the service
  account. The health check of the app in Twenty reports a key Google
  refuses.
- **Answers show `**` and `[text](url)` as plain text.** **Markup syntax** in
  the Chat API configuration is on **Chat**. Set it to **Markdown**.
- **A pasted record link gets no card.** The app is not in the space, no URL
  pattern matches the host of the link, the link is not on the workspace
  connected to the organization of the sender, or the sender matches no
  workspace member. Direct messages with the app and messages that mention it
  go to the assistant instead.
- **"No Twenty member has the email of your Google account."** The email of the Google account
  has to be the email of a member of the connected workspace.
