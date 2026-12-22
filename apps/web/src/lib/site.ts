/**
 * Delivery configuration for the two surfaces: web is marketing, Telegram is
 * the product.
 *
 * This module deliberately imports NOTHING and reads no environment. It is
 * consumed twice - once by the browser bundle and once by `vite-plugins/seo.ts`,
 * which runs in Node while Vite is still loading its config:
 *
 *   - No imports, because Vite bundles a config file's *relative* imports but
 *     externalises bare ones, and `@aquazerofit/shared` resolves to raw
 *     TypeScript that Node then cannot load. An import from the shared package
 *     here fails `vite build` with an error that points at this file rather
 *     than at the import that caused it.
 *
 *   - No environment, because the two callers read environment differently:
 *     the browser has `import.meta.env` (statically replaced at build time) and
 *     Node has `process.env` via Vite's `loadEnv`. Reading either one *inside*
 *     this module would work in one caller and silently return undefined in the
 *     other. Instead `resolveSiteConfig` takes the bag and both callers supply
 *     their own - see `siteConfig.ts` (browser) and the SEO plugin (Node).
 */

export interface SiteConfig {
  /** Public origin of the marketing site, no trailing slash. */
  siteOrigin: string;
  /** Bot hosting the Mini App, without the leading `@`. */
  telegramBotUsername: string;
  /** Mini App short name registered with BotFather, or '' if none. */
  telegramMiniAppShortName: string;
}

/**
 * The values below are the most deployment-specific thing in the repository.
 * A fork that leaves `telegramBotUsername` as-is sends its own visitors to
 * somebody else's bot, so every one of them is overridable at build time.
 */
export const SITE_DEFAULTS: SiteConfig = {
  siteOrigin: 'https://aquazerofit.com',
  telegramBotUsername: 'AquaZeroFitBot',
  /**
   * The Mini App short name is what makes `t.me/<bot>/<app>` open the app
   * directly instead of opening a chat the visitor then has to press Start in
   * - one tap instead of three, on the only conversion step that matters. Set
   * it to '' for a deployment with a bot but no registered Mini App; the link
   * degrades to `t.me/<bot>?startapp=…`, which opens the bot's main Mini App.
   */
  telegramMiniAppShortName: 'app',
};

type EnvBag = Record<string, string | undefined>;

function read(env: EnvBag, key: string): string | undefined {
  const trimmed = env[key]?.trim();
  return trimmed ? trimmed : undefined;
}

export function resolveSiteConfig(env: EnvBag = {}): SiteConfig {
  return {
    siteOrigin: (read(env, 'VITE_SITE_ORIGIN') ?? SITE_DEFAULTS.siteOrigin).replace(/\/+$/, ''),
    telegramBotUsername: (
      read(env, 'VITE_TELEGRAM_BOT_USERNAME') ?? SITE_DEFAULTS.telegramBotUsername
    ).replace(/^@/, ''),
    /* '' is a meaningful value here (bot with no Mini App), so an explicitly
       empty override must survive rather than fall back to the default. */
    telegramMiniAppShortName:
      env.VITE_TELEGRAM_MINI_APP_SHORT_NAME?.trim() ?? SITE_DEFAULTS.telegramMiniAppShortName,
  };
}

/**
 * Telegram deep-link payload limit (`?start=` / `?startapp=`): 1–64 characters
 * drawn from `A–Z a–z 0–9 _ -`. Telegram silently refuses a link whose payload
 * breaks either rule, so attribution has to be *encoded* to fit rather than
 * assumed to fit.
 */
export const TELEGRAM_START_PARAM_MAX_CHARS = 64;

/**
 * Social preview image, resolved against the site origin for OG/Twitter.
 *
 * Must be 1200x630 - the ratio every major crawler crops to. The previous
 * value here was a 1280x900 screenshot, which is close enough to look fine
 * locally and wrong everywhere it actually matters: Twitter and Facebook trim
 * a 1.42:1 image to 1.91:1 by cutting the top and bottom off, which is exactly
 * where a screenshot keeps its heading. This file matches what production
 * serves.
 */
export const SOCIAL_IMAGE_PATH = '/og-image.jpg';

export interface MarketingRoute {
  /** Route path, always rooted, never with a trailing slash (except `/`). */
  path: string;
  /** `<title>`. Kept under ~60 chars so search results do not truncate it. */
  title: string;
  /** Meta description. ~150–160 chars is the usable budget. */
  description: string;
  /**
   * Crawlable copy rendered into the prerendered shell's `<noscript>`. The app
   * is a client-rendered SPA: without this a crawler that does not execute
   * JavaScript sees an empty `<div id="root">` and has nothing but the title to
   * rank on. It is a standalone summary, not a copy of the page.
   */
  summary: string;
  /**
   * Optional fuller `<noscript>` body, for a page whose substance a
   * non-executing fetch has to see rather than a summary of it. Used by
   * /account/deletion: it is the account-deletion URL declared in Play
   * Console, and Google checks that it states how to delete an account and
   * what is erased and kept. Each item is plain text and must say the same thing as
   * the rendered page (legal.test.tsx checks the facts in it against the page).
   */
  noscriptSections?: readonly { heading: string; items: readonly string[] }[];
  /** Relative weight in the sitemap. */
  priority: number;
}

/**
 * Every publicly crawlable route.
 *
 * Single source of the sitemap, the prerendered per-route HTML shells and the
 * runtime `useSeo` defaults. Adding a marketing page means adding it here - a
 * page missing from this list still renders perfectly, it is just invisible to
 * search, which is the kind of omission nobody notices for months.
 */
export const MARKETING_ROUTES: readonly MarketingRoute[] = [
  {
    path: '/',
    title: 'AquaZeroFit | MMA-inspired fitness, nutrition and AI coaching',
    description:
      'Track meals by photo, train at home and follow your progress with 32 AI fighter coaches. Start on Android, Telegram or the web.',
    summary:
      'AquaZeroFit combines MMA-inspired fitness and nutrition on Android, Telegram and the web. Photograph a meal, check the suggested portions and confirm to log it. Your calorie, macro and hydration targets are computed from your own figures using published formulas you could recompute by hand. No invented numbers. Home training adapts to the equipment you actually have, and Aqua Coach answers from your real logged day inside strict wellness boundaries. AquaZeroFit provides general wellness and fitness support only; it does not provide medical diagnosis, treatment or professional healthcare advice. It is free software under the GNU AGPL v3, and it runs in an ordinary web browser as well, for anyone whose network or workplace blocks Telegram.',
    priority: 1,
  },
  {
    path: '/features',
    title: 'Features: meal photos, targets, training | AquaZeroFit',
    description:
      'Meal logging by photograph, calorie and macro targets derived from published formulas, equipment-aware home training, and a coach that answers from your logged day.',
    summary:
      'AquaZeroFit features: log meals by photograph or by searching a food corpus; calorie, macro and hydration targets derived from published formulas rather than from a black box; home training matched to the equipment you actually own; progress tracking across weight and calorie trends; and Aqua Coach, a conversational assistant grounded in your own logged data.',
    priority: 0.8,
  },
  {
    path: '/white-paper',
    title: 'White Paper | AquaZeroFit',
    description: 'Read Why a Rest Day Counts online or download the AquaZeroFit white paper. Explore training, nutrition, AI coaching and how recovery earns XP.',
    summary: 'The AquaZeroFit white paper follows two days of training and recovery. Read all twelve pages online or download the PDF to explore meal logging, AI coaching, privacy controls and the rules behind each level.',
    priority: 0.7,
  },
  {
    path: '/how-it-works',
    title: 'How it works: from meal photo to target | AquaZeroFit',
    description:
      'Build a wellness profile, log your day, and see targets computed from your own figures. Every number is one you could recompute by hand.',
    summary:
      'How AquaZeroFit works: you supply a small set of wellness essentials, and the app derives your calorie, macro and hydration targets from them using published formulas. You log meals by photograph or by search, log your weight, and follow home training matched to your equipment. Targets adapt as measured progress arrives. Every derived number is reproducible by hand from your own inputs.',
    priority: 0.8,
  },
  {
    path: '/aqua-coach',
    title: 'Meet the 32 AI fighter coaches | AquaZeroFit',
    description:
      'A conversational wellness coach grounded in your actual logged day, answering inside boundaries it will not cross. General wellness support only, never medical advice.',
    summary:
      'Aqua Coach is a conversational wellness assistant grounded in your actual logged nutrition, training and progress data rather than in generic advice. It operates inside enforced safety boundaries: it provides general wellness and fitness support only, and it does not provide medical diagnosis, treatment or professional healthcare advice. When a conversation moves outside those limits it says so and signposts real support instead of improvising.',
    priority: 0.8,
  },
  {
    path: '/safety',
    title: 'Safety and boundaries | AquaZeroFit',
    description:
      'The wellness boundary is a product requirement, not a disclaimer: what AquaZeroFit will and will not answer, and how those limits are enforced in code.',
    summary:
      'AquaZeroFit treats its wellness boundary as a product requirement rather than as a disclaimer. It provides general wellness and fitness support only and does not provide medical diagnosis, treatment or professional healthcare advice. Calorie floors, crisis signposting and refusal behaviour are enforced in code and covered by an automated safety evaluation suite that gates every release.',
    priority: 0.6,
  },
  {
    path: '/google-play',
    title: 'AquaZeroFit for Android on Google Play',
    description:
      'Get AquaZeroFit on Google Play. Track meals, hydration, workouts and progress with an AI wellness coach built around your real day.',
    summary:
      'AquaZeroFit for Android is available on Google Play (package fit.aquazero.app). The app brings meal logging by photograph, barcode or search, calorie and macro targets computed from your own profile, home training and Aqua Coach to a native Android app, on the same account as the Telegram Mini App and the web app.',
    priority: 0.6,
  },
  {
    path: '/privacy',
    title: 'Privacy notice | AquaZeroFit',
    description:
      'What AquaZeroFit stores, why it stores it, and which personalisation is opt-in. Your wellness data is yours.',
    summary:
      'The AquaZeroFit privacy notice: what data is stored, why it is stored, how long it is retained, and which personalisation features are opt-in rather than on by default.',
    priority: 0.4,
  },
  {
    /* The privacy-policy URL declared in Play Console. Moving it breaks the
       listing's mandatory policy link. */
    path: '/google-play/privacy-policy',
    title: 'Google Play privacy policy | AquaZeroFit',
    description:
      'Privacy policy for the AquaZeroFit Android app on Google Play: data collected, AI processing, meal photos, retention and deletion.',
    summary:
      'The privacy policy for the AquaZeroFit Android app on Google Play and the AquaZeroFit service it connects to: what data is collected, why, how AI processing and meal photographs are handled, how long data is retained, and how to delete it.',
    priority: 0.4,
  },
  {
    path: '/terms',
    title: 'Terms of use | AquaZeroFit',
    description: 'The terms under which AquaZeroFit is offered, including its wellness boundary.',
    summary:
      'The terms of use for AquaZeroFit, including the general-wellness boundary, acceptable use, payments through Stripe on the web and Telegram Stars inside Telegram, and the GNU AGPL v3 licence the software is offered under.',
    priority: 0.4,
  },
  {
    path: '/refund',
    title: 'Refunds | AquaZeroFit',
    description:
      'How to ask AquaZeroFit for a refund of web premium billed by Stripe, Mini App premium billed with Telegram Stars, or a coach bought with Telegram Stars. Email the support address or send /paysupport.',
    summary:
      'How to ask for a refund from AquaZeroFit, operated by Luminara Digital Pty Ltd. Web premium is a Stripe subscription: Stripe bills it again each period, and that subscription lasts until the end of the period already paid. Inside the Telegram Mini App, coaches are one-time Telegram Stars purchases. Premium in the Mini App, when a Stars price is configured, is a 30 day Stars subscription: each payment lasts until the expiration Telegram reports, and it is not extended when a renewal does not arrive. A support refund of a Stars charge returns that charge and stops further renewals. Overlapping paid periods last until the latest end, and are not added together. Email info@luminara.digital, or send /paysupport to the bot, and include the account that paid and what you bought. The request itself does not refund the payment.',
    priority: 0.3,
  },
  {
    /* The account-deletion URL declared in Play Console (Data safety and the
       account deletion requirement). Moving it breaks the declaration. */
    path: '/account/deletion',
    title: 'Delete your account | AquaZeroFit',
    description:
      'How to delete your AquaZeroFit account and its data, from the app or any browser: what is erased, what is kept, and how long it takes.',
    summary:
      'You can delete your AquaZeroFit account and its data yourself, from the Android app, the Telegram Mini App or any web browser, without contacting anyone. This page explains where the control is, what deletion erases, what is kept and why, and how long it takes.',
    noscriptSections: [
      {
        heading: 'How to delete your account',
        items: [
          'In the Android app or the Telegram Mini App: open Settings, choose “Delete account”, and confirm.',
          'From any web browser, without the app installed: sign in at https://aquazerofit.com/sign-in with your email address and password, open Settings, choose “Delete account”, and confirm.',
          'If you cannot sign in, reset your password from the sign-in page, or write to info@luminara.digital from the address on the account.',
        ],
      },
      {
        heading: 'What happens, and when',
        items: [
          'Your account is flagged and erased automatically after 30 days. Confirming a second time within that window erases it immediately.',
          'Signing in on the web or in the Android app cancels a pending deletion. Opening the Telegram Mini App does not.',
          'When the account is erased, every session is revoked.',
          'A web subscription billed by Stripe is cancelled at erasure. A Google Play subscription is billed by Google and is not cancelled by deleting the account: cancel it in the Play Store.',
        ],
      },
      {
        heading: 'What is erased',
        items: [
          'Deletion removes your profile, logs, plans, coach conversations, remembered facts and any meal photographs still on disk.',
          'Your account record, sign-in credentials and any linked Telegram identity.',
        ],
      },
      {
        heading: 'What is kept, and why',
        items: [
          'Credit and security-audit records survive, with your identity stripped out of them.',
          'Referral and sharing counts remain only as aggregates, with the referral value and huddle code dropped.',
        ],
      },
    ],
    priority: 0.4,
  },
  {
    path: '/support',
    title: 'Support | AquaZeroFit',
    description: 'How to get help with AquaZeroFit, report a problem, or reach a real person.',
    summary:
      'How to get support for AquaZeroFit: common questions, how to report a problem or a security vulnerability, and how to reach a person.',
    priority: 0.4,
  },
];

/**
 * Route prefixes that must never be indexed: the signed-in application and the
 * auth screens. None of them are useful search results, and indexing them
 * competes with the marketing pages for the same queries.
 */
export const NON_INDEXABLE_PREFIXES: readonly string[] = [
  '/api/',
  '/uploads/',
  '/sign-in',
  '/welcome',
  /* Host surfaces for the native app (the WebView challenge page). They are
     not pages a human navigates to and they carry no content to rank. */
  '/mobile/',
  '/setup',
  '/onboarding',
  '/nutrition',
  '/workouts',
  '/recipes',
  '/progress',
  '/coach',
  '/challenges',
  '/settings',
  '/plan',
];

export function marketingRoute(path: string): MarketingRoute | undefined {
  const normalised = path !== '/' ? path.replace(/\/+$/, '') : path;
  return MARKETING_ROUTES.find((route) => route.path === normalised);
}

/** Absolute canonical URL for a route path. */
export function canonicalUrl(siteOrigin: string, path: string): string {
  return path === '/' ? `${siteOrigin}/` : `${siteOrigin}${path}`;
}
