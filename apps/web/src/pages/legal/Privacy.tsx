/**
 * /privacy — privacy notice.
 *
 * Everything describing the software's behaviour is taken from the code:
 * the photo lifecycle (vision router), memory retention (shared constants),
 * account deletion and the anonymised ledger/audit retention (me/service.ts),
 * and the Open Food Facts barcode fallback, whose disclosure here is a
 * REQUIRED pre-launch action recorded in docs/research/security-privacy-review.md.
 * The recipients table lists each outbound integration in apps/api, apps/web
 * and the Android build; adding one means adding its row and its country.
 *
 * Operator-specific facts come from ./operator and are marked in the page
 * until supplied. See that file before publishing.
 */
import { Link } from 'react-router-dom';
import {
  FOOD_PHOTO_SAMPLE_RETENTION_DAYS,
  GROWTH_EVENT_RETENTION_DAYS,
  MEAL_PHOTO_MAX_BYTES,
  MEMORY_REJECTED_RETENTION_DAYS,
  RANGES,
  SOURCE_CODE_URL,
} from '@aquazerofit/shared';
import { LegalPage, List, Notice, P, Section, Table, type Clause } from './LegalLayout';
import { Fact } from './operator';

const CLAUSES: Clause[] = [
  { id: 'summary', heading: 'The short version' },
  { id: 'who', heading: 'Who is responsible' },
  { id: 'what', heading: 'What we collect' },
  { id: 'why', heading: 'Why we use it' },
  { id: 'ai', heading: 'AI processing' },
  { id: 'photos', heading: 'Meal photographs' },
  { id: 'third-parties', heading: 'Who else sees it' },
  { id: 'overseas', heading: 'Data sent outside Australia' },
  { id: 'retention', heading: 'How long it is kept' },
  { id: 'rights', heading: 'Your controls and rights' },
  { id: 'security', heading: 'Security' },
  { id: 'children', heading: 'Age' },
  { id: 'changes', heading: 'Changes and contact' },
];

/**
 * `googlePlay` renders the same policy at the URL declared in Play Console
 * (/google-play/privacy-policy). One body, two framings: the public site and
 * the Play listing cannot drift into contradictory disclosures.
 */
export default function PrivacyPage({ googlePlay = false }: { googlePlay?: boolean }) {
  const mib = Math.round(MEAL_PHOTO_MAX_BYTES / (1024 * 1024));

  return (
    <LegalPage
      path={googlePlay ? '/google-play/privacy-policy' : '/privacy'}
      crumb={googlePlay ? 'Google Play privacy policy' : 'Privacy'}
      title={googlePlay ? 'Google Play privacy policy' : 'Privacy notice'}
      lead={
        googlePlay
          ? 'This policy applies to the AquaZeroFit Android app on Google Play and the AquaZeroFit service it connects to. It explains what we collect, why we use it, who else can see it, and how to delete it.'
          : 'What AquaZeroFit collects, why, who else can see it, and how to get rid of it. The service handles what you eat and what you weigh, so this is written to be read rather than to be survived.'
      }
      clauses={CLAUSES}
    >
      <Section id="summary" index={1} heading="The short version">
        <List
          items={[
            'We collect what you enter - your wellness profile, food and water logs, workouts, weights - plus the account details needed to sign you in.',
            'Meal photographs are stripped of their metadata on upload, never served publicly, and deleted within a day of the analysis finishing, unless you choose to let us keep them to improve food recognition.',
            'AI features send the relevant slice of your data to a model provider. They are off until you consent, and the coach only remembers facts you have approved.',
            'You can delete your account from the app. Doing so erases your data and anonymises the records we must keep.',
            'We do not sell your data, and we do not use it for advertising.',
          ]}
        />
        <Notice icon="info">
          {googlePlay
            ? 'This is the privacy policy for the Google Play listing. The Android app and the AquaZeroFit service it connects to follow this same policy, which is also published as the privacy notice on this site.'
            : 'This notice describes the software. If you are reading it on a deployment run by someone other than the authors, the operator named below is the one answerable for it.'}
        </Notice>
      </Section>

      <Section id="who" index={2} heading="Who is responsible">
        <P>
          The service is operated by <Fact name="legalName" hint="operator legal name" />, at{' '}
          <Fact name="postalAddress" hint="postal address" />. Privacy questions and requests go to{' '}
          <Fact name="privacyEmail" hint="privacy contact" />.
        </P>
        <P>
          Our servers and primary database are in{' '}
          <Fact name="hostingRegion" hint="hosting region" />. Database backups and request logs,
          which hold IP addresses, are kept in{' '}
          <Fact name="backupRegion" hint="backup and log locations" />. Requests reach our servers
          through Cloudflare&apos;s global network. Sections 7 and 8 set out who else receives
          data and where.
        </P>
      </Section>

      <Section id="what" index={3} heading="What we collect">
        <Table
          caption="Categories of data collected"
          head={['Category', 'What it includes']}
          rows={[
            [
              'Account',
              'Email address and a password hash, or - if you arrive through Telegram - the account identifier Telegram supplies. A display name and timezone if you set them.',
            ],
            [
              'Wellness profile',
              'Age, sex, height, weight, activity level and goal. Equipment you own and foods you need to avoid.',
            ],
            [
              'Logs',
              'Meals and their nutrition values, water, workouts completed, and weights you record - each with the date you assigned it.',
            ],
            [
              'Generated content',
              'Meal plans, training plans, recipes and coach conversations produced for you, and any facts you have approved the coach to remember.',
            ],
            [
              'Usage',
              'Credit transactions for AI features, and security audit events such as sign-ins and refused requests.',
            ],
            [
              'Referral and sharing',
              'When you share a card or create, join or share a buddy huddle, we record that the action happened, which kind it was, and the huddle code. If you arrived from an invite or a campaign link, the referral and campaign values from that link are recorded with it. These are counts of actions, not a profile of your browsing, and they are never sold or used for advertising.',
            ],
            [
              'Technical',
              'IP address and request metadata, used for rate limiting and abuse investigation.',
            ],
          ]}
        />
        <P>
          Health-adjacent data - what you eat, what you weigh - is treated as sensitive throughout,
          which is why the AI features that use it are gated behind consent rather than on by
          default.
        </P>
        <P>
          On Android, three device features are used only when you turn them on, and what they
          reach stays narrow:
        </P>
        <List
          items={[
            'Health Connect, if you connect it in Settings: the app reads your steps, heart rate (the day’s average and lowest), total calories burned and last night’s sleep duration, for today and last night only. These figures are read and shown on your device. They are not sent to our servers, not shared with anyone, not used for advertising and not used to train AI. Disconnect at any time in Settings or in Health Connect.',
            'The microphone, only after you tap the microphone in the coach, and only while it is listening. Android’s default speech recognition service turns what you say into text. That service may process the audio off the device; the audio is not sent to us. We receive only the text you then choose to send, handled like any other coach message. We never record, receive or store audio.',
            'The camera, only when you photograph a meal or scan a barcode. Barcodes are read on your device.',
          ]}
        />
        <P>
          Our use of information received from Health Connect adheres to the Health Connect
          Permissions policy, including its Limited Use requirements. The activity recognition
          permission is requested only because Android requires it before an app can show an
          ongoing workout notification; the app does not read activity data with it.
        </P>
        <Notice icon="info">
          We set no advertising or third-party cookies and run no third-party analytics on the web.
          The Android app sends crash reports and usage analytics to Firebase only if you turn on
          anonymised analytics. The referral values above are stored in your browser&apos;s local
          storage, under the key{' '}
          <code className="rounded bg-surface-variant/60 px-1 py-0.5 text-[0.9em]">azf_attr_v1</code>
          , so a huddle invite still works after you sign up. Clearing site data removes it. It is
          used only for that invite and is never used for advertising or to follow you across other
          sites.
        </Notice>
      </Section>

      <Section id="why" index={4} heading="Why we use it">
        <List
          items={[
            'To run the service you asked for: computing your targets, keeping your logs, generating the plans and answers you request.',
            'To keep the service working and safe: rate limiting, abuse investigation, and auditing whether the safety guardrails fired.',
            'To improve our own food recognition, only if you turn on food photo training.',
            'To meet legal and accounting obligations, which is the only reason any record survives your account deletion.',
          ]}
        />
        <P>
          We handle personal information under the Privacy Act 1988 (Cth) and the Australian
          Privacy Principles. Your wellness profile and logs are health information, and we collect
          them with your consent, which you give when you turn on wellness data processing and
          enter them. AI personalisation, anonymised analytics and food photo training each have
          their own consent, are off until you turn them on, and can be withdrawn at any time in
          Settings.
        </P>
      </Section>

      <Section id="ai" index={5} heading="AI processing">
        <P>
          Some features send a slice of your data to a third-party model provider: analysing a meal
          photograph, generating a plan or recipe, and answering in the coach. The slice is the
          minimum the feature needs - for the coach, that is today&apos;s nutrition totals, the
          session on your plan, a progress summary, and recent conversation.
        </P>
        <List
          items={[
            'AI personalisation is off until you turn it on, and can be switched off again at any time.',
            'The coach may propose facts to remember about you. They stay proposals until you confirm them, and confirmed facts can be deleted individually or all at once.',
            'Facts you reject are kept briefly - so the same suggestion is not made again - and then erased.',
            <>
              The providers in use on this deployment are{' '}
              <Fact name="aiProviders" hint="configured AI providers" />, reached through their
              APIs. Their own API terms govern what they do with the data they receive. We
              last verified those terms on{' '}
              <Fact name="aiProvidersVerifiedOn" hint="date provider terms last verified" />;
              provider terms change, so this date is re-checked whenever a provider is added,
              removed or revises its terms.
            </>,
          ]}
        />
        <Notice icon="lock">
          The deterministic parts of the product - your targets, meal totals, hydration, charts, the
          exercise library - involve no model and no third party at all.
        </Notice>
      </Section>

      <Section id="photos" index={6} heading="Meal photographs">
        <P>
          A photograph of a meal is taken with a device that knows where you live, so the upload
          path is deliberately narrow.
        </P>
        <List
          items={[
            `Uploads are limited to ${mib} MB and must actually decode as an image - the type your device declares is not trusted.`,
            'EXIF, XMP, IPTC and ICC metadata are discarded by re-encoding the image before it is stored. GPS coordinates, capture time and camera serial do not survive.',
            'The file is stored under an unguessable name and is never exposed on a public path.',
            'It is sent to the vision provider for analysis, and the result is returned to you as a proposal. Nothing is written to your logs until you confirm it.',
            'The photograph and its job record are deleted within 24 hours of the analysis finishing. If the analysis fails, the photograph is deleted immediately.',
          ]}
        />
        <P>
          Food photo training is a separate choice, off until you turn it on in Settings. Every
          feature works the same either way. If it is on, then when you confirm a meal we keep the
          photograph, what the model identified and the foods and amounts you confirmed, linked to
          your account, to develop and test our own food recognition. We do not sell these
          photographs. A photograph holds whatever was in the frame, so leave out anything you
          would not want kept.
        </P>
        <P>
          Turning it off deletes the photographs and labels we hold from you at once. It cannot
          undo training already carried out with them.
        </P>
      </Section>

      <Section id="third-parties" index={7} heading="Who else sees it">
        <Table
          caption="Third parties"
          head={['Recipient', 'Why', 'What reaches them', 'Where processed']}
          rows={[
            [
              'Google Cloud',
              'Runs our servers and database.',
              'Everything stored in your account, and request logs with your IP address.',
              <>
                <Fact name="hostingRegion" hint="hosting region" />; backups and logs in{' '}
                <Fact name="backupRegion" hint="backup and log locations" />.
              </>,
            ],
            [
              'Cloudflare',
              'Delivers this site, relays every request from the apps to our servers, and runs the Turnstile check on sign-up and password reset.',
              'Your IP address and each request as it passes through. Turnstile also reads signals from your browser to tell a person from a script.',
              'Cloudflare’s global network, usually the data centre nearest you.',
            ],
            [
              <Fact key="ai" name="aiProviders" hint="configured AI providers" />,
              'Meal-photo analysis, plans, recipes and coach replies.',
              'The feature-specific slice described above, when you use an AI feature.',
              'The United States and other countries where each provider operates.',
            ],
            [
              'Resend',
              'Sends password-reset email.',
              'Your email address and the message.',
              'United States; sent from its Tokyo, Japan region.',
            ],
            [
              'Stripe',
              'Takes subscription payments on the web.',
              'Your account identifier, and the email and card details you enter on Stripe’s checkout page. Card details never reach us.',
              'United States.',
            ],
            [
              'Google Play',
              'Takes subscription payments in the Android app.',
              'The purchase record and a one-way hash of your account identifier. Payment details stay with Google.',
              'Google’s global infrastructure.',
            ],
            [
              'Firebase (Google)',
              'Crash reports and usage analytics from the Android app, only if you turn on anonymised analytics; web sign-in, where it is enabled.',
              'App and installation identifiers, crash details, device model and in-app events; for sign-in, your email address and password.',
              'Google’s global infrastructure.',
            ],
            [
              'Google Fonts',
              'Serves the typefaces and icons this site displays.',
              'Your IP address and browser details, each time a page loads. Nothing about your account.',
              'Google’s global infrastructure.',
            ],
            [
              'Telegram',
              'Signs you in to the Telegram Mini App, sends bot messages, and takes payments in Telegram Stars.',
              'If you use the Telegram Mini App, Telegram supplies signed launch data identifying your Telegram account, and receives the bot messages and Stars invoices we send you. Their own privacy terms cover your use of Telegram itself.',
              'Telegram’s own infrastructure, as its privacy policy describes.',
            ],
            [
              'Open Food Facts',
              'Looks up a barcode that is not in our local mirror.',
              'The barcode. No account identifier or token is sent - but the request reveals to them that someone at your IP address scanned that product.',
              'France.',
            ],
          ]}
        />
        <P>We do not sell personal data, and we do not share it with advertisers.</P>
      </Section>

      <Section id="overseas" index={8} heading="Data sent outside Australia">
        <P>
          Your account&apos;s primary database is in Australia, but some of the recipients above
          are not. Under Australian Privacy Principle 8 of the Privacy Act 1988 (Cth), these are the
          countries your personal information may be disclosed to:
        </P>
        <List
          items={[
            'United States: Stripe and Resend, and the AI providers, which may also process data in other countries where they operate.',
            'Japan: Resend sends our email from its Tokyo region.',
            'France: Open Food Facts, for barcode lookups.',
            'Cloudflare, Google (Firebase, Google Fonts, Google Play and Gemini) and Telegram run infrastructure in many countries, so what they handle may be processed wherever they operate.',
            <>
              Database backups and request logs:{' '}
              <Fact name="backupRegion" hint="backup and log locations" />.
            </>,
          ]}
        />
        <P>Each receives only what the table above says reaches it.</P>
      </Section>

      <Section id="retention" index={9} heading="How long it is kept">
        <Table
          caption="Retention periods"
          head={['Data', 'Kept for']}
          rows={[
            ['Your account, profile and logs', 'Until you delete your account.'],
            [
              'Meal photographs',
              'Up to 24 hours after the analysis finishes; immediately on failure.',
            ],
            [
              'Meal photographs kept for food photo training',
              `Up to ${FOOD_PHOTO_SAMPLE_RETENTION_DAYS} days after you confirm the meal, or until you turn the choice off or delete your account, whichever comes first.`,
            ],
            [
              'Facts you rejected for the coach to remember',
              `${MEMORY_REJECTED_RETENTION_DAYS} days, then erased.`,
            ],
            [
              'Account after you request deletion',
              '30 days, then purged automatically. Requesting deletion a second time purges it at once.',
            ],
            [
              'Credit ledger and security audit records',
              'Retained after deletion for financial integrity and abuse investigation, with your identity removed: the user reference is replaced with “anonymised” and any identifiers left in the record are hashed.',
            ],
            [
              'Referral and sharing records',
              `${GROWTH_EVENT_RETENTION_DAYS} days, then deleted automatically. Deleting your account does not wait for that: it drops the referral and huddle code from any of your remaining records, so what is left counts an action without pointing back at you.`,
            ],
          ]}
        />
      </Section>

      <Section id="rights" index={10} heading="Your controls and rights">
        <P>Inside the app you can, at any time and without asking anyone:</P>
        <List
          items={[
            'Turn AI personalisation on or off.',
            'Turn food photo training on or off.',
            'Review, confirm, reject or delete every fact the coach has remembered.',
            'Edit or delete individual logs.',
            'Download a copy of your data from Settings → Export my data (JSON), on the web or in the Android app.',
            'Delete your account, which erases your data as set out above.',
          ]}
        />
        <P>
          The export is a single JSON file holding your account record, consents, profile, logs,
          plans, coach conversations and remembered facts, and your credit and audit records.
        </P>
        <P>
          Depending on where you live you may also have rights to access a copy of your data, to
          correct it, to restrict or object to processing, to portability, and to complain to a
          supervisory authority. For anything the app does not do for you, write to{' '}
          <Fact name="privacyEmail" hint="privacy contact" />. We respond to access and correction
          requests <Fact name="privacyResponseTime" hint="privacy response time" />.
        </P>
        <P>
          To complain about how we have handled your personal information, write to{' '}
          <Fact name="privacyEmail" hint="privacy contact" /> first; we respond{' '}
          <Fact name="privacyResponseTime" hint="privacy response time" />. If you are not satisfied with our response, you can complain to the Office of the Australian
          Information Commissioner (OAIC) at{' '}
          <a
            href="https://www.oaic.gov.au"
            target="_blank"
            rel="noreferrer noopener"
            className="text-primary hover:text-secondary underline underline-offset-2"
          >
            oaic.gov.au
          </a>
          .
        </P>
        <Notice icon="delete" tone="coral">
          Deletion is real: your profile, logs, plans, conversations, remembered facts and any meal
          photographs still on disk are erased. Only the anonymised ledger and audit entries remain,
          and they no longer point at you. Step-by-step instructions, including how to delete your
          account from a browser without the app, are on the{' '}
          <Link to="/account/deletion" className="text-primary hover:text-secondary underline underline-offset-2">
            account deletion page
          </Link>
          .
        </Notice>
      </Section>

      <Section id="security" index={11} heading="Security">
        <P>
          Passwords are stored hashed with bcrypt. Sessions use short-lived access tokens with
          rotating refresh tokens. Requests are rate limited per account and per network, and
          sign-in failures are throttled. Uploads are validated by decoding rather than by trusting
          the declared type.
        </P>
        <P>
          The{' '}
          <Link to="/safety" className="text-primary hover:text-secondary underline underline-offset-2">
            safety page
          </Link>{' '}
          sets out the specifics, and the source is public if you would rather read the code than
          our description of it.
        </P>
      </Section>

      <Section id="children" index={12} heading="Age">
        <P>
          The service is not designed for children. The wellness profile accepts ages from{' '}
          {RANGES.age.min} upward, and accounts should not be created for anyone younger. If you
          are under 18, check with a parent or guardian before using the service, and do not use it
          if the law where you live sets a higher minimum age for consenting to this kind of
          processing.
        </P>
      </Section>

      <Section id="changes" index={13} heading="Changes and contact">
        <P>
          If this notice changes materially we will say so in the app before the change takes
          effect. The version in force is the one published here, effective{' '}
          <Fact name="effectiveDate" hint="effective date" />.
        </P>
        <P>
          Privacy requests: <Fact name="privacyEmail" hint="privacy contact" />. General help:{' '}
          <Link to="/support" className="text-primary hover:text-secondary underline underline-offset-2">
            the support page
          </Link>
          . Security vulnerabilities should go through{' '}
          <a
            href={`${SOURCE_CODE_URL}/blob/main/SECURITY.md`}
            target="_blank"
            rel="noreferrer noopener"
            className="text-primary hover:text-secondary underline underline-offset-2"
          >
            private vulnerability reporting
          </a>{' '}
          rather than email.
        </P>
      </Section>
    </LegalPage>
  );
}
