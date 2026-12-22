/**
 * Landing page content sections below the hero.
 *
 * Uses typed `ScreenshotId` from `PhoneShowcase.tsx`, Corner Card 16px/8px
 * radii and hairline rules, AU/UK copy consistency, and an asymmetric 12-column
 * closing launchpad instead of a generic 3-equal-box grid.
 */
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SOURCE_CODE_URL } from '@aquazerofit/shared';
import { PlayStoreBadge, TelegramCta, WebFallbackLink } from './Chrome';
import { DeviceFrame, type ScreenshotId } from './PhoneShowcase';
import { Reveal } from './motion';
import { CornerStage } from './scene/CornerStage';
import { MealTraceDemo } from './scene/MealTraceDemo';
import { BeltRail } from './scene/BeltRail';

const H2 =
  'font-heading text-[clamp(2.25rem,1.55rem+2.8vw,4rem)] font-semibold leading-[0.98] tracking-[-0.015em] text-on-surface [text-wrap:balance]';
const LEAD = 'mt-5 max-w-[34em] text-[17px] leading-relaxed text-on-surface-variant [text-wrap:pretty]';

function MoreLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="group inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-primary transition-colors duration-150 hover:text-on-surface"
    >
      {children}
      <span
        className="material-symbols-outlined text-[18px] transition-transform duration-150 group-hover:translate-x-0.5"
        aria-hidden="true"
      >
        arrow_forward
      </span>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Screens (3D interactive phone showcase)                             */
/* ------------------------------------------------------------------ */

const SCREENS: ReadonlyArray<{
  id: ScreenshotId;
  title: string;
  caption: string;
  rail: string;
  alt: string;
}> = [
  {
    id: 'dashboard',
    title: 'Today at a glance',
    caption: 'Calories remaining, macro split and hydration, all computed from your own figures.',
    rail: '2,382 kcal left · computed live',
    alt: 'Today: 2,382 kcal left as the lead figure, protein, carbs and fat against target as ruled rows, and the day’s checklist of meals, workout and water.',
  },
  {
    id: 'nutrition',
    title: 'Per-meal logging',
    caption: 'Scan a barcode, look up a food or check what you had for lunch yesterday.',
    rail: 'Barcode scanner and food search',
    alt: 'Nutrition day view: 2,382 kcal remaining of a 2,580 goal, macros against target, quick actions to scan a meal or barcode, and each meal of the day.',
  },
  {
    id: 'coach',
    title: 'A coach that knows your day',
    caption: 'Grounded in what you have logged, with the wellness boundary always on screen.',
    rail: '32 fighter personas',
    alt: 'Coach chat with Akin: advice on easing into a recovery jog, under the persistent wellness disclaimer.',
  },
  {
    id: 'recipe',
    title: 'Recipes you can log as cooked',
    caption: 'Per-serving calories and macros, allergens called out, and the full method cached for offline reading.',
    rail: 'Offline cached · allergen safe',
    alt: 'Recipe: avocado and egg sourdough toast at 440 kcal per serving with protein, carbs and fat, an allergen note, a servings stepper and the ingredient list.',
  },
  {
    id: 'workouts',
    title: 'Training that fits your kit',
    caption: 'Choose a session for the equipment you have, or find exercises that need none.',
    rail: 'Home workout library',
    alt: 'Workouts: today’s full-body strength session with its exercises and a start button, the training week, and the exercise library.',
  },
  {
    id: 'progress',
    title: 'Progress over 7, 30 and 90 days',
    caption: 'Weight journey and calorie trend, so a single heavy day reads as a single day.',
    rail: '28-day consistency window',
    alt: 'Progress: current weight 80.0 kg as the lead figure, change since start, and the 28-day consistency window.',
  },
];

export function Gallery() {
  const [active, setActive] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const last = SCREENS.length - 1;
    let next = active;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight')
      next = active === last ? 0 : active + 1;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft')
      next = active === 0 ? last : active - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  const current = SCREENS[active]!;

  return (
    <section id="screens" aria-labelledby="screens-title" className="scroll-mt-24">
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-20">
        <div className="min-w-0">
          <Reveal>
            <p className="stat-label text-primary">Inside AquaZeroFit</p>
            <h2 id="screens-title" className={`${H2} mt-2`}>
              See a day in the app.
            </h2>
            <p className={LEAD}>
              Explore real Android screens from a sample account. Switch between meals, workouts and progress to see what you can track.
            </p>
          </Reveal>

          <Reveal delay={50}>
            <div
              role="tablist"
              aria-label="Application screens"
              aria-orientation="vertical"
              onKeyDown={onKeyDown}
              className="mt-9 border-b border-outline-variant/60"
            >
              {SCREENS.map((screen, i) => {
                const selected = i === active;
                return (
                  <button
                    key={screen.id}
                    ref={(el) => {
                      tabs.current[i] = el;
                    }}
                    role="tab"
                    type="button"
                    id={`screen-tab-${screen.id}`}
                    aria-selected={selected}
                    aria-controls="screen-panel"
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActive(i)}
                    className="group relative block min-h-[52px] w-full border-t border-outline-variant/60 py-4 pl-5 text-left"
                  >
                    <span
                      className={`absolute bottom-3 left-0 top-3 w-0.5 origin-top bg-primary transition-transform duration-200 ease-out ${
                        selected ? 'scale-y-100' : 'scale-y-0'
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={`block font-heading text-[22px] font-semibold leading-tight transition-colors duration-150 ${
                        selected
                          ? 'text-on-surface'
                          : 'text-on-surface-variant group-hover:text-on-surface'
                      }`}
                    >
                      {screen.title}
                    </span>
                    {selected && (
                      <span className="mt-1.5 block max-w-[32em] text-[15px] leading-relaxed text-on-surface-variant">
                        {screen.caption}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </Reveal>
        </div>

        <Reveal delay={70}>
          <div
            id="screen-panel"
            role="tabpanel"
            aria-labelledby={`screen-tab-${current.id}`}
            className="mx-auto w-[280px] sm:w-[324px]"
          >
            <DeviceFrame id={current.id} alt={current.alt} caption={current.rail} />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* The split: who does what + interactive meal trace                   */
/* ------------------------------------------------------------------ */

type Actor = 'You' | 'Model' | 'Code';

const ACTOR_TONE: Record<Actor, string> = {
  You: 'text-secondary',
  Model: 'text-primary',
  Code: 'text-on-surface',
};

const MEAL_STEPS: Array<{ actor: Actor; title: string; body: string }> = [
  {
    actor: 'You',
    title: 'Photograph the plate',
    body: 'Or scan a barcode, or search. The photo is stripped of EXIF data on upload and never served publicly.',
  },
  {
    actor: 'Model',
    title: 'Check the suggested foods',
    body: 'AI identifies the foods on your plate and suggests portions for you to review.',
  },
  {
    actor: 'You',
    title: 'You confirm or correct',
    body: 'Nothing reaches your day until you accept it. The photo is deleted within a day.',
  },
  {
    actor: 'Code',
    title: 'See your macros',
    body: 'The app uses food database values and your portions to calculate calories, protein, carbs and fat.',
  },
];

const FACTS = [
  {
    term: 'Targets',
    body: 'See how your profile, goal and activity level shape your calorie and hydration targets.',
  },
  {
    term: 'Allergens',
    body: 'Meal suggestions are checked against your listed allergens. If the app cannot verify a suggestion, it leaves it out.',
  },
  {
    term: 'Training',
    body: 'Choose the equipment you have at home. Your plan adapts as you log workouts.',
  },
  {
    term: 'Progress',
    body: 'Weight journey and calorie trend over 7, 30 and 90 days, so one heavy day reads as one day.',
  },
];

export function Split() {
  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-24">
      <Reveal>
        <p className="stat-label text-primary">Photo meal logging</p>
        <h2 id="features-title" className={`${H2} mt-2 max-w-[14em]`}>
          What’s in your breakfast?
        </h2>
        <p className={LEAD}>
          Take a photo and check the suggested portions. Try it with avocado toast below. Adjust the eggs or sourdough and watch the calories and macros change.
        </p>
      </Reveal>

      <Reveal delay={60}>
        <div className="breakfast-demo">
          <img src="/campaign/breakfast.webp" width="1672" height="941" loading="lazy" alt="Poached eggs and sliced avocado on sourdough toast" />
          <MealTraceDemo />
        </div>
      </Reveal>

      <ol className="mt-12 grid gap-px overflow-hidden rounded-card border border-outline-variant/75 bg-outline-variant/60 sm:grid-cols-2 lg:grid-cols-4">
        {MEAL_STEPS.map((step, i) => (
          <Reveal as="li" key={step.title} delay={i * 40} className="bg-surface p-6 sm:p-7">
            <p className="flex items-baseline justify-between text-[13px]">
              <span className="tabular-nums text-on-surface-variant">Step {i + 1}</span>
              <span className={`font-semibold ${ACTOR_TONE[step.actor]}`}>{step.actor}</span>
            </p>
            <h3 className="mt-5 font-heading text-[26px] font-semibold leading-[1.05] text-on-surface [text-wrap:balance]">
              {step.title}
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-on-surface-variant [text-wrap:pretty]">
              {step.body}
            </p>
          </Reveal>
        ))}
      </ol>

      <Reveal>
        <dl className="mt-14 grid gap-x-16 sm:grid-cols-2">
          {FACTS.map((fact) => (
            <div key={fact.term} className="grid gap-2 border-t border-outline-variant/60 py-6 md:grid-cols-[8rem_minmax(0,1fr)]">
              <dt className="font-heading text-[22px] font-semibold leading-tight text-on-surface">{fact.term}</dt>
              <dd className="text-[16px] leading-relaxed text-on-surface-variant [text-wrap:pretty]">{fact.body}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-wrap gap-x-8">
          <MoreLink to="/features">Every feature in detail</MoreLink>
          <MoreLink to="/how-it-works">How it works, step by step</MoreLink>
        </div>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Coach: Interactive 3D Fighter Corner Stage                          */
/* ------------------------------------------------------------------ */

export function CoachDemo() {
  return (
    <section id="coach" aria-labelledby="coach-title" className="scroll-mt-24">
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,4.5fr)_minmax(0,7.5fr)] lg:gap-14">
        <Reveal>
          <p className="stat-label text-primary">Your Corner · 32 AZX Fighters</p>
          <h2 id="coach-title" className={`${H2} mt-2`}>
            Who’s in your corner?
          </h2>
          <p className={LEAD}>
            Try the calm of a Muay Thai fighter or the energy of a kickboxer. Ask what to cook after training or how your week is going. Aqua Coach draws on the meals and workouts you log.
          </p>
          <ul className="mt-7 border-b border-outline-variant/60">
            {[
              'Get answers based on your targets, logs and plan',
              'Choose what your coach can remember',
              'Unlock all 32 coaches through regular use',
            ].map((item) => (
              <li key={item} className="flex gap-3 border-t border-outline-variant/60 py-3.5 text-[15.5px] leading-relaxed text-on-surface">
                <span className="material-symbols-outlined mt-0.5 text-[20px] text-secondary" aria-hidden="true">
                  check
                </span>
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <MoreLink to="/aqua-coach">Meet the fighter coaches</MoreLink>
          </div>
        </Reveal>

        <Reveal delay={60} className="min-w-0">
          <CornerStage />
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Fight Record Belts + Safety Guarantees                              */
/* ------------------------------------------------------------------ */

const INVARIANTS = [
  {
    title: 'Food data',
    body: 'The app calculates calories from food data and confirmed portions.',
  },
  {
    title: 'Minimum calorie targets',
    body: 'The app shows you when a minimum calorie limit changes your target.',
  },
  {
    title: 'Nothing logs itself',
    body: 'Photo recognition waits for your explicit confirmation before a single kilojoule reaches your day.',
  },
  {
    title: 'Medical questions are refused',
    body: 'Diagnosis, treatment, crisis and extreme-diet content get a supportive signpost, not an answer.',
  },
  {
    title: 'Personalisation is opt-in',
    body: 'Choose whether to personalise your AI coach. You approve each memory before it’s saved.',
  },
  {
    title: 'Credit history',
    body: 'Each credit transaction stays on record, including any credits returned to you.',
  },
];

export function Safety() {
  return (
    <section id="safety" aria-labelledby="safety-title" className="scroll-mt-24 space-y-16">
      <Reveal>
        <BeltRail />
      </Reveal>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
        <Reveal>
          <p className="stat-label text-primary">Your data & wellbeing</p>
          <h2 id="safety-title" className={`${H2} mt-2`}>
            You stay in control.
          </h2>
          <p className={LEAD}>
            Review a meal before it goes in your log, decide what your coach remembers and see how the app sets limits on calorie targets.
          </p>
          <div className="mt-4">
            <MoreLink to="/safety">Read about safety and privacy</MoreLink>
          </div>
        </Reveal>

        <Reveal delay={50}>
          <dl className="grid border-b border-outline-variant/60 sm:grid-cols-2 sm:gap-x-10">
            {INVARIANTS.map((item) => (
              <div key={item.title} className="border-t border-outline-variant/60 py-6">
                <dt className="font-heading text-[22px] font-semibold leading-tight text-on-surface">
                  {item.title}
                </dt>
                <dd className="mt-2 text-[15.5px] leading-relaxed text-on-surface-variant [text-wrap:pretty]">
                  {item.body}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Ways in — Asymmetric 12-column editorial launchpad                  */
/* ------------------------------------------------------------------ */

export function WaysIn() {
  return (
    <section id="get" aria-labelledby="get-title" className="scroll-mt-24">
      <Reveal>
        <p className="stat-label text-primary">Start Anywhere</p>
        <h2 id="get-title" className={`${H2} mt-2 max-w-[12em]`}>
          Three ways in. One account.
        </h2>
        <p className={LEAD}>
          Start wherever you already are. Your profile, logs and plan follow you between them.
        </p>
      </Reveal>

      <div className="mt-10 grid gap-5 lg:grid-cols-12">
        {/* Dominant primary surface (Telegram) — 7 cols */}
        <Reveal className="flex flex-col justify-between rounded-card border border-primary-fixed-dim/40 bg-surface-container p-7 sm:p-8 lg:col-span-7">
          <div>
            <p className="stat-label text-secondary">Zero install · Instant start</p>
            <h3 className="mt-2 font-heading text-[32px] font-semibold leading-none text-on-surface sm:text-[38px]">
              Telegram Mini App
            </h3>
            <p className="mt-3 max-w-[42ch] text-[16px] leading-relaxed text-on-surface-variant">
              Opens inside the Telegram client you already have. No download, no new password,
              and the app follows your Telegram theme.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <TelegramCta placement="final" />
          </div>
        </Reveal>

        {/* Secondary surfaces stacked on 5 cols */}
        <div className="grid gap-5 lg:col-span-5">
          <Reveal delay={40} className="lp-card flex flex-col justify-between p-6">
            <div>
              <h3 className="font-heading text-[26px] font-semibold leading-none text-on-surface">
                Android
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-on-surface-variant">
                The native app on Google Play, with photo logging and barcode scanning built in.
              </p>
            </div>
            <div className="mt-5 flex">
              <PlayStoreBadge placement="final" />
            </div>
          </Reveal>

          <Reveal delay={80} className="lp-card flex flex-col justify-between p-6">
            <div>
              <h3 className="font-heading text-[26px] font-semibold leading-none text-on-surface">
                Browser
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-on-surface-variant">
                Telegram blocked at work? The browser version is the same app and the same account.
              </p>
            </div>
            <div className="mt-5 flex">
              <WebFallbackLink placement="final" />
            </div>
          </Reveal>
        </div>
      </div>

      <Reveal>
        <div className="mt-5 flex flex-col items-start gap-6 rounded-card border border-primary/40 bg-surface-container p-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-[38em]">
            <p className="stat-label text-primary">AquaZeroFit white paper · 12 pages</p>
            <h3 className="mt-2 font-heading text-[28px] font-semibold leading-tight text-on-surface">
              Why a rest day counts
            </h3>
            <p className="mt-2 text-base leading-relaxed text-on-surface-variant">
              Follow two days in fight camp. See how a meal photo becomes a log, how your coach
              uses it and why recovery earns XP.
            </p>
            <Link to="/white-paper" className="mt-2 inline-flex min-h-[44px] items-center font-semibold text-primary hover:underline">
              Read online →
            </Link>
          </div>
          <a
            href="/AquaZeroFit-White-Paper.pdf"
            download
            className="azf-cta-text inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-primary-fixed-dim px-5 py-3 text-[15px] font-semibold hover:brightness-110 lg:shrink-0"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
            </svg>
            Download white paper (PDF)
          </a>
        </div>
      </Reveal>

      <Reveal>
        <div className="mt-5 flex flex-col gap-4 rounded-card border border-outline-variant/65 bg-surface-container-low p-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-[38em]">
            <h3 className="font-heading text-[24px] font-semibold leading-tight text-on-surface">
              Open source, licence and all.
            </h3>
            <p className="mt-2 text-[15.5px] leading-relaxed text-on-surface-variant">
              Free software under the GNU AGPL v3. Read how your targets are computed, check the
              guardrails, or run the whole platform yourself: with no AI keys configured it falls
              back to a deterministic offline engine.
            </p>
          </div>
          <a
            href={SOURCE_CODE_URL}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 text-[15px] font-semibold text-primary transition-colors duration-150 hover:text-on-surface"
          >
            Read the source
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_outward
            </span>
          </a>
        </div>
      </Reveal>
    </section>
  );
}
