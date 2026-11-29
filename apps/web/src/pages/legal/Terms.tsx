/**
 * /terms: terms of use for the hosted service.
 *
 * Note the distinction this page has to hold: the AGPL v3 governs the software
 * and the rights it gives you over the code. These terms govern use of the
 * hosted service. They are separate instruments and neither replaces the other.
 *
 * Liability, warranty and governing-law clauses are the parts a lawyer must
 * write for the operator's jurisdiction; they are marked rather than guessed.
 */
import { Link } from 'react-router-dom';
import {
  FREE_TIER_DAILY_CREDITS,
  PREMIUM_TIER_DAILY_CREDITS,
  RANGES,
  SOURCE_CODE_URL,
} from '@aquazerofit/shared';
import { LegalPage, List, Notice, P, Section, type Clause } from './LegalLayout';
import { Fact } from './operator';

const CLAUSES: Clause[] = [
  { id: 'agreement', heading: 'This agreement' },
  { id: 'service', heading: 'What the service is' },
  { id: 'not-medical', heading: 'Not medical advice' },
  { id: 'eligibility', heading: 'Who may use it' },
  { id: 'account', heading: 'Your account' },
  { id: 'acceptable-use', heading: 'Acceptable use' },
  { id: 'ai-output', heading: 'AI output' },
  { id: 'credits', heading: 'Credits, payments and availability' },
  { id: 'your-content', heading: 'Your content' },
  { id: 'software-licence', heading: 'The software licence' },
  { id: 'termination', heading: 'Ending the agreement' },
  { id: 'liability', heading: 'Warranties and liability' },
  { id: 'law', heading: 'Governing law and changes' },
];

export default function TermsPage() {
  return (
    <LegalPage
      path="/terms"
      crumb="Terms"
      title="Terms of use"
      lead="The rules for using the hosted AquaZeroFit service. Short, and worth reading, particularly the parts about what the service is not."
      clauses={CLAUSES}
    >
      <Section id="agreement" index={1} heading="This agreement">
        <P>
          These terms are between you and <Fact name="legalName" hint="operator legal name" />, who
          operates the service. By creating an account or using the service you accept them. If you
          do not, do not use the service.
        </P>
      </Section>

      <Section id="service" index={2} heading="What the service is">
        <P>
          AquaZeroFit is a general wellness and fitness tool. It computes nutrition and hydration
          targets from figures you provide, records what you log, generates meal and training
          suggestions, and offers a conversational coach constrained to that subject matter.
        </P>
      </Section>

      <Section id="not-medical" index={3} heading="Not medical advice">
        <Notice icon="medical_information" tone="coral">
          AquaZeroFit provides general wellness and fitness support only. It does not provide
          medical diagnosis, treatment or professional healthcare advice, and nothing it produces is
          a substitute for a qualified clinician.
        </Notice>
        <P>
          Do not use the service to diagnose or treat a condition, and do not delay seeking
          professional care because of something it told you. If you are pregnant, managing a
          medical condition, recovering from injury, or have a history of disordered eating, speak
          to a healthcare professional before acting on anything here.
        </P>
        <P>
          If you are in crisis, the service will not attempt to help you and will point you to real
          support instead. Please use it.
        </P>
      </Section>

      <Section id="eligibility" index={4} heading="Who may use it">
        <P>
          You must be at least {RANGES.age.min} years old, and old enough under the law of{' '}
          <Fact name="jurisdiction" hint="governing jurisdiction" /> to agree to these terms. The
          service is not intended for children.
        </P>
      </Section>

      <Section id="account" index={5} heading="Your account">
        <List
          items={[
            'Give accurate details. The targets the service computes are only as sound as the figures you enter.',
            'Keep your credentials to yourself. You are responsible for activity under your account.',
            'One person per account. Do not share an account with someone whose body and goals are not yours. The maths will be wrong for both of you.',
            'Tell us promptly if you believe your account has been accessed by someone else.',
          ]}
        />
      </Section>

      <Section id="acceptable-use" index={6} heading="Acceptable use">
        <P>You agree not to:</P>
        <List
          items={[
            'Attempt to get the service to produce medical advice, or to circumvent its safety guardrails, including by role-play or hypothetical framing.',
            'Use it to pursue an unsafe calorie target, or to support disordered eating in yourself or anyone else.',
            'Scrape it, overload it, or work around rate limits.',
            'Attempt to access another user’s data, or probe the service for vulnerabilities outside the process in our security policy.',
            'Upload content you have no right to upload, or anything unlawful.',
          ]}
        />
        <P>
          Testing the safety guardrails in good faith and reporting what you find is welcome. That
          is what the{' '}
          <a
            href={`${SOURCE_CODE_URL}/blob/main/SECURITY.md`}
            target="_blank"
            rel="noreferrer noopener"
            className="text-primary hover:text-secondary underline underline-offset-2"
          >
            security policy
          </a>{' '}
          is for.
        </P>
      </Section>

      <Section id="ai-output" index={7} heading="AI output">
        <P>
          Some features use language and vision models. Their output is generated, not verified: a
          portion estimated from a photograph can be wrong, and a suggestion is a suggestion. You
          decide what to log and what to eat.
        </P>
        <P>
          Numbers presented as fact (your targets, your logged totals, your trends) are computed
          deterministically rather than generated, and the{' '}
          <Link to="/safety" className="text-primary hover:text-secondary underline underline-offset-2">
            safety page
          </Link>{' '}
          explains where that line sits.
        </P>
      </Section>

      <Section id="credits" index={8} heading="Credits, payments and availability">
        <P>
          AI features consume credits. The free allowance is {FREE_TIER_DAILY_CREDITS} credits each
          day. Premium raises that allowance to {PREMIUM_TIER_DAILY_CREDITS} credits each day.
          That figure is a cap. Unspent credits bank at most two days of the allowance for the
          tier you are on. Deterministic features (targets, logging, hydration, the exercise
          library, charts) do not consume credits and keep working when the allowance is spent.
        </P>
        <P>Credits are a daily allowance. They are not a product you can buy on their own.</P>
        <P>
          On the web, premium is a subscription billed by Stripe. You pay on Stripe&apos;s checkout
          page, and the card details stay with Stripe. The price and the billing period are the ones
          Stripe holds for this service. The plan page shows both before you pay, which is why these
          terms do not copy a price into this sentence. Each time Stripe marks an invoice paid,
          premium runs through the end of the period on that invoice, including the first payment
          and each renewal.
        </P>
        <P>
          The app has no button that cancels a Stripe subscription. To ask for a cancellation, email{' '}
          <Fact name="supportEmail" hint="support contact" /> or, in Telegram, send /paysupport to
          the bot. The bot replies with that email and a link to the{' '}
          <Link to="/refund" className="text-primary hover:text-secondary underline underline-offset-2">
            refund page
          </Link>
          . Premium runs through the end of the period on the last paid invoice. It ends when Stripe
          reports that subscription deleted. That subscription's periods then stop counting. A
          period from another Stripe subscription, from Stars, or from Play stays until its own end.
        </P>
        <P>
          Inside the Telegram Mini App, digital goods are sold in Telegram Stars. The Mini App does
          not open Stripe checkout. A locked coach can be bought for the Stars price shown for that
          coach before you pay. The price comes from the roster, not from the request. The purchase
          unlocks that coach on your account. Coach purchases do not renew. The same coach also
          unlocks when you reach the level the roster requires, and the purchase is refused if you
          already have that coach.
        </P>
        <P>
          Premium inside the Mini App, when a Stars price is configured for this deployment, is a
          Telegram Stars subscription. The billing period is 30 days (2592000 seconds). The plan
          page shows the Stars price before you pay, which is why these terms do not copy a price.
          It renews every 30 days until you cancel. Cancel in Telegram: Settings, then My Stars,
          then Subscriptions. You keep Premium until the period you have already paid for ends.
          Each successful payment, including a renewal, keeps that subscription's premium until the
          expiration Telegram reports for that payment. If a renewal payment does not arrive, that
          subscription is not extended. The Mini App does not cancel the subscription for you.
        </P>
        <P>
          A support refund of a Stars charge returns the Stars for that charge and stops further
          renewals of that subscription. It does not end a Stripe or Play period that is still in
          the future.
        </P>
        <P>
          When more than one of Stripe, Stars and Play has a paid period on the account, premium
          lasts until the latest of those periods. The periods are not added together.
        </P>
        <P>
          On Android, when Google Play billing is configured, premium is a Play subscription. The
          app opens Google Play&apos;s subscription settings, which is where that subscription is
          managed and cancelled. A Play subscription that Google reports as revoked or expired ends
          premium.
        </P>
        <P>
          To ask for a refund, use the same email or send /paysupport. Say which account paid and
          what you bought. The refund page sets out the same steps. The app has no refund button,
          and neither that page nor the /paysupport reply refunds a payment by itself. Telegram&apos;s
          own support cannot refund a purchase made in this bot.
        </P>
        <P>
          The service is provided as it is available. It may change, be interrupted for maintenance,
          or have features withdrawn. Third-party model providers can also fail, in which case AI
          features degrade while the deterministic ones continue.
        </P>
      </Section>

      <Section id="your-content" index={9} heading="Your content">
        <P>
          What you enter and upload remains yours. You grant us only the permission needed to run
          the service for you: to store it, process it, and pass the relevant slice to a model
          provider when you use a feature that requires one. We do not use your content to train
          models, and we do not sell it.
        </P>
        <P>
          The{' '}
          <Link to="/privacy" className="text-primary hover:text-secondary underline underline-offset-2">
            privacy notice
          </Link>{' '}
          sets out what is collected and how long it is kept.
        </P>
      </Section>

      <Section id="software-licence" index={10} heading="The software licence">
        <P>
          AquaZeroFit is free software under the GNU Affero General Public Licence v3. That licence
          governs the <em>code</em>: your right to read it, modify it and run your own instance.
          These terms govern the <em>hosted service</em> we operate. They are separate, and nothing
          here restricts the rights the AGPL grants you over the software.
        </P>
        <P>
          Because the service is offered over a network, the corresponding source of the running
          version is available to you:{' '}
          <a
            href={SOURCE_CODE_URL}
            target="_blank"
            rel="noreferrer noopener"
            className="text-primary hover:text-secondary underline underline-offset-2"
          >
            here
          </a>
          . If you run a modified version for others, the AGPL requires you to offer them your
          modified source too.
        </P>
      </Section>

      <Section id="termination" index={11} heading="Ending the agreement">
        <P>
          You can stop at any time by deleting your account in the app. Deletion erases your data as
          described in the privacy notice, after a 30-day grace period, or immediately if you
          confirm the request a second time.
        </P>
        <P>
          We may suspend or close an account that breaches these terms, particularly the acceptable
          use clause. Where it is safe and lawful to do so, we will say why.
        </P>
      </Section>

      <Section id="liability" index={12} heading="Warranties and liability">
        <P>
          Our services come with guarantees that cannot be excluded under the Australian Consumer
          Law. Nothing in these terms excludes, restricts or modifies those guarantees, or any other
          right you have under consumer law that cannot lawfully be limited.
        </P>
        <P>
          Subject to those rights, the service is provided without any other warranty. AquaZeroFit
          gives general wellness and fitness information, not medical advice, and to the extent the
          law allows we are not liable for loss that comes from relying on it in place of advice
          from a qualified health professional.
        </P>
      </Section>

      <Section id="law" index={13} heading="Governing law and changes">
        <P>
          These terms are governed by the law of{' '}
          <Fact name="jurisdiction" hint="governing jurisdiction" />, and disputes go to its courts.
        </P>
        <P>
          If we change these terms materially we will say so in the app before the change takes
          effect. The version in force is the one published here, effective{' '}
          <Fact name="effectiveDate" hint="effective date" />. Questions go to{' '}
          <Fact name="supportEmail" hint="support contact" />.
        </P>
      </Section>
    </LegalPage>
  );
}
