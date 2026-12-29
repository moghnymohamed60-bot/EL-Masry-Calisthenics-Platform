# Automatic email

Messages are written to the `EmailOutbox` table together with the change that causes them, then delivered over SMTP. A mail server that is down therefore delays messages but does not lose them: they are tried again with growing pauses. **Admin > Emails** shows every message, its error, and a button to try again.

## Messages

| Message | Sent |
| --- | --- |
| Welcome, request received | At sign-up |
| Renewal received | When a client asks to renew |
| New request | To the coach, for both of the above |
| Payment confirmed, subscription active | When the coach changes the status |
| New weekly plan | When a personal plan is published |
| Ending soon | 7, 3 and 1 days before the end |
| Subscription ended | On the last day, unless a renewal follows |
| Password link, password changed, address changed | Account security |

Clients get each message in the language they used on the site. The texts are in `backend/src/email/templates.ts`.

## Set up

1. Choose an SMTP provider (Brevo, Amazon SES, Postmark, Mailgun, Google Workspace and others all work) and add your domain there.
2. Create the DNS records that the provider shows. Without them most messages land in spam:
   - **SPF**: one `TXT` record on the domain that names the provider. A domain may have only one SPF record.
   - **DKIM**: the provider's `TXT` or `CNAME` records.
   - **DMARC**: a `TXT` record on `_dmarc.your-domain.com`. Start with `v=DMARC1; p=none; rua=mailto:you@your-domain.com` and move to `p=quarantine` once reports look right.
3. Fill in `.env` and restart:

   ```bash
   SMTP_HOST=smtp.provider.com
   SMTP_PORT=587
   SMTP_SECURE=false          # true for port 465
   SMTP_USER=...
   SMTP_PASS=...
   MAIL_FROM="EL Masry Calisthenics <no-reply@your-domain.com>"
   MAIL_REPLY_TO=coach@your-domain.com
   ADMIN_NOTIFY_EMAIL=        # empty: the admin accounts
   ```

4. The server log says `Email server connection verified.` Send yourself a test from **Admin > Emails**.

`MAIL_FROM` must use the domain that has the records. The connection is always encrypted; the server refuses to send a password without TLS.
