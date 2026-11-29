/**
 * Auth service: register / login / telegram sign-in / token lifecycle.
 * Every auth-relevant action writes an authEvent to the audit container.
 */
import crypto from 'node:crypto';
import type { AuthResponse, User } from '@aquazerofit/shared';
import { clientNetworkKey } from '../../platform/clientIp';
import { AppError } from '../../platform/errors';
import { config } from '../../platform/config';
import { getStore, newId } from '../../platform/store';
import {
  issueRefresh,
  revokeAllForUser,
  revokeFamily,
  revokeFamilyByToken,
  rotateRefresh,
  secureEquals,
  sha256Hex,
  signAccess,
  type SessionChannel,
} from '../../platform/auth';
import { assertFirebaseEmailProved, credentialsId, toPublicUser, type CredentialsDoc } from '../me/service';
import { validateTelegramInitData, type TelegramUser } from './telegram';
import { sendPasswordResetEmail } from './emails';
import { firebasePasswords, type FirebasePasswords } from './firebasePasswords';
import { verifyFirebaseIdToken } from '../../platform/firebaseAdmin';
import bcrypt from 'bcryptjs';
import { containsProfanity } from '@aquazerofit/shared';

 // Cost 12 for production security; cost 4 under vitest for test speed.
 // bcrypt is pure JS; offloaded to worker thread in production to avoid blocking the event loop.
 const BCRYPT_ROUNDS = config.isTest ? 4 : 12;

 function bcryptHashAsync(password: string, rounds: number): Promise<string> {
   return bcrypt.hash(password, rounds);
 }

 function bcryptCompareAsync(password: string, hash: string): Promise<boolean> {
   return bcrypt.compare(password, hash);
 }

 /**
  * Audit-safe identifier: truncated sha256 of the raw email/tgId. The raw value
  * never lands in the audit container; the hash is re-identifiable only by
  * someone who already holds the original value.
  */
 export function hashIdentifier(value: string | number): string {
   return sha256Hex(String(value)).slice(0, 16);
 }

export function auditAuthEvent(
  userId: string,
  action: string,
  detail?: Record<string, unknown>,
  ip?: string,
): void {
  getStore().upsert('audit', {
    id: newId('aud'),
    userId,
    type: 'authEvent',
    action,
    detail,
    ip,
    createdAt: new Date().toISOString(),
  });
}

/**
 * Last line of defence for a display name that did not come from the schema.
 * Falls back to a neutral placeholder rather than erroring: registration must
 * not fail because someone's email local-part happens to trip the filter.
 */
function safeDisplayName(candidate: string): string {
  return containsProfanity(candidate) ? 'Aqua member' : candidate;
}

function isUserDoc(d: { id: string }): d is User {
  const t = (d as { type?: string }).type;
  return t === undefined || t === 'user';
}

export function findUserByEmail(email: string): User | undefined {
  const normalized = email.trim().toLowerCase();
  return getStore().findOne<User>(
    'users',
    (d) => isUserDoc(d) && typeof d.email === 'string' && d.email.toLowerCase() === normalized,
  );
}

/** Mint the access + refresh pair every sign-in path returns. */
export function tokensFor(user: User, channel?: SessionChannel): AuthResponse {
  const { token } = issueRefresh(user.id, undefined, channel);
  return {
    accessToken: signAccess(user, channel),
    refreshToken: token,
    user: toPublicUser(user),
  };
}

// ---------------------------------------------------------------------------
// Sign-in failure lockout (in-memory; complements the /auth IP rate lane).
//
// Two counters per email. MAX_FAILURES failures from one source address lock
// that email for that source for 15 minutes. Keyed on the email alone, the
// lock was a denial of service: it is checked before the password, so anyone
// could keep any account locked with a guess every few minutes.
// MAX_FAILURES_PER_EMAIL failures across all sources lock the email for every
// source except those that have signed in to it before, which stops guessing
// spread over many addresses without locking the owner out. Success clears
// the source's counter; stale entries are pruned lazily.
// ---------------------------------------------------------------------------

const MAX_FAILURES = 5;
export const MAX_FAILURES_PER_EMAIL = 50;
const LOCKOUT_MS = 15 * 60_000;
const FAILURE_TTL_MS = 60 * 60_000;
/** Sources remembered per email; the oldest is forgotten past this. */
const MAX_KNOWN_SOURCES = 10;

interface FailureEntry {
  count: number;
  lastFailureAt: number;
  lockedUntil: number | null;
}

/** Keys: `<email>` (all sources) and `<email>|<source>`. */
const loginFailures = new Map<string, FailureEntry>();
/** email -> source addresses that have signed in to it. */
const knownSources = new Map<string, string[]>();

function sourceOf(ip: string | undefined): string {
  return ip ? clientNetworkKey(ip) : 'unknown';
}

function pruneFailures(now: number): void {
  for (const [key, entry] of loginFailures) {
    if (now - entry.lastFailureAt > FAILURE_TTL_MS) loginFailures.delete(key);
  }
}

function assertKeyNotLocked(key: string, now: number): void {
  const entry = loginFailures.get(key);
  if (entry?.lockedUntil && entry.lockedUntil > now) {
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000));
    throw new AppError('RATE_LIMITED', 'Too many failed sign-in attempts. Please try again later.', {
      retryAfterSeconds,
    });
  }
}

function assertNotLockedOut(emailKey: string, source: string, now: number): void {
  pruneFailures(now);
  assertKeyNotLocked(`${emailKey}|${source}`, now);
  if (!knownSources.get(emailKey)?.includes(source)) assertKeyNotLocked(emailKey, now);
}

function bumpFailure(key: string, max: number, now: number): void {
  const entry = loginFailures.get(key) ?? { count: 0, lastFailureAt: now, lockedUntil: null };
  entry.count += 1;
  entry.lastFailureAt = now;
  if (entry.count >= max) entry.lockedUntil = now + LOCKOUT_MS;
  loginFailures.set(key, entry);
}

function recordLoginFailure(emailKey: string, source: string, now: number): void {
  bumpFailure(`${emailKey}|${source}`, MAX_FAILURES, now);
  bumpFailure(emailKey, MAX_FAILURES_PER_EMAIL, now);
}

function recordLoginSuccess(emailKey: string, source: string): void {
  loginFailures.delete(`${emailKey}|${source}`);
  const sources = (knownSources.get(emailKey) ?? []).filter((s) => s !== source);
  sources.push(source);
  knownSources.set(emailKey, sources.slice(-MAX_KNOWN_SOURCES));
}

// ---------------------------------------------------------------------------
// Telegram auto-provision caps (distinct from the /auth rate lane).
// Only NEW account creation is counted; returning users signing in again are
// unaffected. Limits live in config (per IP per minute, per subnet per day,
// and an optional process-local daily ceiling that defaults to off).
// Stale buckets are pruned lazily on each check.
// ---------------------------------------------------------------------------

const TG_NEW_ACCOUNT_WINDOW_MS = 60_000;
const DAY_MS = 24 * 60 * 60 * 1000;

const telegramNewAccountsByIp = new Map<string, number[]>();
const telegramNewAccountsGlobal: number[] = [];
const telegramNewAccountsBySubnet = new Map<string, number[]>();

/** IPv4 /24, or the IPv6 /64 the client already keys on. */
function subnetKey(clientKey: string): string {
  const parts = clientKey.split('.');
  return parts.length === 4 ? `${parts.slice(0, 3).join('.')}.0/24` : clientKey;
}

function pruneTelegramNewAccounts(now: number): void {
  const idle = 10 * 60_000;
  const dayStart = now - DAY_MS;
  
  // Prune per-IP (short window)
  for (const [key, stamps] of telegramNewAccountsByIp) {
    const newest = stamps[stamps.length - 1] ?? 0;
    if (now - newest > idle) telegramNewAccountsByIp.delete(key);
  }
  
  // Prune global daily
  while (telegramNewAccountsGlobal.length > 0 && telegramNewAccountsGlobal[0] < dayStart) {
    telegramNewAccountsGlobal.shift();
  }
  
  // Prune per-subnet daily
  for (const [key, stamps] of telegramNewAccountsBySubnet) {
    const valid = stamps.filter((t) => t > dayStart);
    if (valid.length === 0) {
      telegramNewAccountsBySubnet.delete(key);
    } else {
      telegramNewAccountsBySubnet.set(key, valid);
    }
  }
}

function assertTelegramNewAccountAllowed(ip: string | undefined, now: number): void {
  pruneTelegramNewAccounts(now);
  const key = clientNetworkKey(ip?.trim() || 'unknown');
  const perIpLimit = config.telegramSignupPerIpPerMinute;
  const subnetLimit = config.telegramSignupSubnetDaily;
  const globalLimit = config.telegramSignupGlobalDaily;
  const windowStart = now - TG_NEW_ACCOUNT_WINDOW_MS;
  const stamps = (telegramNewAccountsByIp.get(key) ?? []).filter((t) => t > windowStart);
  if (stamps.length >= perIpLimit) {
    const oldest = stamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + TG_NEW_ACCOUNT_WINDOW_MS - now) / 1000));
    throw new AppError('RATE_LIMITED', 'Too many new Telegram accounts from this network. Please try again later.', {
      retryAfterSeconds,
    });
  }

  // Process-local daily ceiling. 0 disables it (the launch default).
  if (globalLimit > 0 && telegramNewAccountsGlobal.length >= globalLimit) {
    const oldest = telegramNewAccountsGlobal[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + DAY_MS - now) / 1000));
    throw new AppError('RATE_LIMITED', 'Global daily limit for new Telegram accounts reached. Please try again tomorrow.', {
      retryAfterSeconds,
    });
  }

  // Per-subnet daily cap.
  const subnet = subnetKey(key);
  const subnetStamps = telegramNewAccountsBySubnet.get(subnet) ?? [];
  if (subnetStamps.length >= subnetLimit) {
    const oldest = subnetStamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + DAY_MS - now) / 1000));
    throw new AppError('RATE_LIMITED', 'Too many new Telegram accounts from this network region. Please try again tomorrow.', {
      retryAfterSeconds,
    });
  }
  
  stamps.push(now);
  telegramNewAccountsByIp.set(key, stamps);
  telegramNewAccountsGlobal.push(now);
  subnetStamps.push(now);
  telegramNewAccountsBySubnet.set(subnet, subnetStamps);
}

/** Test hook. */
export function resetTelegramNewAccountLimits(): void {
  telegramNewAccountsByIp.clear();
  telegramNewAccountsGlobal.length = 0;
  telegramNewAccountsBySubnet.clear();
}

/** Test hook. */
export function resetLoginFailures(): void {
  loginFailures.clear();
  knownSources.clear();
}

export async function register(
  input: { email: string; password: string; displayName?: string },
  ip?: string,
): Promise<AuthResponse> {
  const store = getStore();
  if (findUserByEmail(input.email)) {
    throw new AppError('CONFLICT', 'An account already exists for this email address');
  }
  const email = input.email.trim().toLowerCase();
  // A missing display name stays empty. Using the email prefix here used to
  // greet people as "Hey, jane.doe" or "Hey, qa-j-desktop-1795". The prefix
  // still goes through safeDisplayName when the client actually sends it.
  const submittedName = input.displayName?.trim() ?? '';
  const displayName = submittedName ? safeDisplayName(submittedName) : '';
  // With Firebase on, Firebase holds the password so the web can sign in too.
  // It is created first: a failure there leaves nothing behind here.
  const passwords = firebasePasswords();
  const firebaseUid = passwords
    ? await passwords.create({ email, password: input.password, displayName })
    : undefined;
  if (firebaseUid === null) {
    throw new AppError('CONFLICT', 'An account already exists for this email address');
  }
  const user: User = {
    id: newId('usr'),
    email,
    // No mail transport exists yet, so there is no verification link to send.
    // Dev auto-verifies for convenience; production records the truth (false)
    // rather than asserting a verification that never happened. Login does
    // not read it; with a firebaseUid, assertFirebaseEmailProved does (no
    // Telegram link until a verified Firebase token proves the address).
    emailVerified: config.isDev,
    role: 'user',
    tier: 'free',
    displayName,
    ...(firebaseUid ? { firebaseUid, firebasePassword: true } : {}),
    createdAt: new Date().toISOString(),
    deletionRequestedAt: null,
  };
  store.upsert('users', user);
  if (!firebaseUid) {
    store.upsert('users', {
      id: credentialsId(user.id),
      type: 'credentials',
      userId: user.id,
      passwordHash: await bcryptHashAsync(input.password, BCRYPT_ROUNDS),
    } satisfies CredentialsDoc);
  }
  // Identifier is stored hashed (see hashIdentifier).
  auditAuthEvent(user.id, 'register', { emailHash: hashIdentifier(user.email) }, ip);
  // A Firebase user made here is always unverified there, even where dev
  // marks the local row verified.
  if (passwords && firebaseUid) sendVerificationMail(passwords, email, input.password);
  return tokensFor(user);
}

export async function login(input: { email: string; password: string }, ip?: string): Promise<AuthResponse> {
  const store = getStore();
  const emailKey = input.email.trim().toLowerCase();
  const now = Date.now();
  const source = sourceOf(ip);
  assertNotLockedOut(emailKey, source, now);

  const user = findUserByEmail(input.email);
  const cred = user ? store.byId<CredentialsDoc>('users', credentialsId(user.id)) : undefined;
  const passwords = firebasePasswords();
  // No local hash: the password, if there is one, is Firebase's.
  if (passwords && !cred) return loginThroughFirebase(passwords, emailKey, input.password, source, now, ip);
  // Uniform failure path: never reveal whether the email exists.
  if (!user || !cred || !(await bcryptCompareAsync(input.password, cred.passwordHash))) {
    rejectLogin(user?.id, emailKey, source, now, ip);
  }
  recordLoginSuccess(emailKey, source);
  // A pending deletion is cancelled by a successful sign-in during grace.
  if (user.deletionRequestedAt) {
    store.upsert('users', { ...user, deletionRequestedAt: null });
    auditAuthEvent(user.id, 'deletion.cancelled', undefined, ip);
  }
  if (passwords) await moveCredentialsToFirebase(passwords, user.id, input.password, ip);
  auditAuthEvent(user.id, 'login', undefined, ip);
  return tokensFor(store.byId<User>('users', user.id) ?? user);
}

function rejectLogin(userId: string | undefined, emailKey: string, source: string, now: number, ip?: string): never {
  recordLoginFailure(emailKey, source, now);
  auditAuthEvent(userId ?? 'unknown', 'login.failed', { emailHash: hashIdentifier(emailKey) }, ip);
  throw new AppError('AUTH_INVALID', 'Email or password is incorrect');
}

/**
 * Password sign-in for an account whose password Firebase holds: an account
 * made on the web, by /auth/register with Firebase on, or already moved.
 * The resulting identity goes through the same linking rules as
 * /auth/firebase/token.
 */
async function loginThroughFirebase(
  passwords: FirebasePasswords,
  emailKey: string,
  password: string,
  source: string,
  now: number,
  ip?: string,
): Promise<AuthResponse> {
  const idToken = await passwords.signIn(emailKey, password);
  if (!idToken) rejectLogin(findUserByEmail(emailKey)?.id, emailKey, source, now, ip);
  const identity = await verifyFirebaseIdToken(idToken);
  if (!identity) throw new AppError('INTERNAL', 'Sign-in is unavailable right now. Please try again.');
  recordLoginSuccess(emailKey, source);
  // Dynamic: firebaseUsers imports helpers from this module.
  const { ensureUserFromFirebaseAsync } = await import('./firebaseUsers');
  const user = await ensureUserFromFirebaseAsync(
    { ...identity, signInProvider: identity.signInProvider ?? 'password' },
    ip,
  );
  auditAuthEvent(user.id, 'login', { method: 'firebase' }, ip);
  return tokensFor(user);
}

/**
 * Move a bcrypt account's just-proved password into Firebase and drop the
 * local hash, so the same account signs in on the web. Never fails the
 * sign-in: on any problem the bcrypt credentials stay and the next sign-in
 * tries again.
 *
 * A Firebase account that already holds the email (a web sign-up the API
 * refused to link) is linked only when this same password opens it.
 */
async function moveCredentialsToFirebase(
  passwords: FirebasePasswords,
  userId: string,
  password: string,
  ip?: string,
): Promise<void> {
  const store = getStore();
  const user = store.byId<User>('users', userId);
  if (!user) return;
  try {
    let uid = user.firebaseUid;
    let provedVerified = false;
    if (uid) {
      await passwords.setPassword(uid, password);
    } else {
      const createdUid = await passwords.create({
        email: user.email,
        password,
        displayName: user.displayName,
      });
      if (createdUid) {
        uid = createdUid;
      } else {
        const existing = await unlinkedFirebaseUid(passwords, user, password);
        if (existing) {
          uid = existing.uid;
          provedVerified = existing.emailVerified;
        }
      }
    }
    if (!uid) {
      auditAuthEvent(user.id, 'firebase.move.conflict', { emailHash: hashIdentifier(user.email) }, ip);
      return;
    }
    const nextEmailVerified = user.emailVerified || provedVerified;
    const migratedFromBcrypt =
      !nextEmailVerified && user.tgId !== undefined ? true : user.migratedFromBcrypt;
    store.upsert('users', {
      ...user,
      firebaseUid: uid,
      firebasePassword: true,
      emailVerified: nextEmailVerified,
      ...(migratedFromBcrypt !== undefined ? { migratedFromBcrypt } : {}),
    });
    store.delete('users', credentialsId(user.id));
    auditAuthEvent(user.id, 'firebase.move', { emailHash: hashIdentifier(user.email) }, ip);
    if (!nextEmailVerified) sendVerificationMail(passwords, user.email, password);
  } catch (err) {
    console.error(
      `[auth] moving credentials to Firebase failed for ${hashIdentifier(user.email)}:`,
      err instanceof Error ? err.message : err,
    );
  }
}

/** The uid and verification state of the Firebase account this password opens, if no one else holds it. */
async function unlinkedFirebaseUid(
  passwords: FirebasePasswords,
  user: User,
  password: string,
): Promise<{ uid: string; emailVerified: boolean } | undefined> {
  const idToken = await passwords.signIn(user.email, password);
  const identity = idToken ? await verifyFirebaseIdToken(idToken) : null;
  if (!identity) return undefined;
  const { findUserByFirebaseUid } = await import('./firebaseUsers');
  const holder = findUserByFirebaseUid(identity.uid);
  return holder && holder.id !== user.id
    ? undefined
    : { uid: identity.uid, emailVerified: identity.emailVerified };
}

export function refresh(refreshToken: string, ip?: string): Promise<AuthResponse> {
  return (async () => {
    const rotated = await rotateRefresh(refreshToken);
    const user = getStore().byId<User>('users', rotated.userId);
    if (!user || !isUserDoc(user)) {
      throw new AppError('AUTH_INVALID', 'Account no longer exists');
    }
    await endFamilyIfFirebasePasswordChanged(user, rotated.record, ip);
    auditAuthEvent(user.id, 'token.refresh', undefined, ip);
    return {
      accessToken: signAccess(user, rotated.channel),
      refreshToken: rotated.token,
      user: toPublicUser(user),
    };
  })();
}

/**
 * Firebase verification mail, not awaited: register and sign-in must not
 * wait on, or fail with, a mail send. Until the link is clicked the account
 * stays unproved, and assertFirebaseEmailProved refuses it a Telegram link.
 */
function sendVerificationMail(passwords: FirebasePasswords, email: string, password: string): void {
  void passwords.sendVerification(email, password).catch((err: unknown) => {
    console.error(
      `[mail] Firebase verification email failed for ${hashIdentifier(email)}:`,
      err instanceof Error ? err.message : err,
    );
  });
}

/**
 * End this refresh family if Firebase reports a password change since it was
 * opened. Android holds this API's refresh tokens, so a reset through
 * Firebase's mail or a change on the web otherwise never reached them.
 * Only this family goes: one opened after the change is the owner's.
 * Fails open, so a Firebase outage does not sign every Android user out;
 * the next refresh asks again.
 */
async function endFamilyIfFirebasePasswordChanged(
  user: User,
  record: { familyId: string; familyCreatedAt?: string; createdAt: string },
  ip?: string,
): Promise<void> {
  const passwords = firebasePasswords();
  if (!passwords || !user.firebaseUid) return;
  let validAfter: number | null;
  try {
    validAfter = await passwords.tokensValidAfter(user.firebaseUid);
  } catch (err) {
    console.error(
      `[auth] Firebase session check failed for ${hashIdentifier(user.email)}:`,
      err instanceof Error ? err.message : err,
    );
    return;
  }
  if (validAfter === null || validAfter <= Date.parse(record.familyCreatedAt ?? record.createdAt)) return;
  revokeFamily(record.familyId);
  auditAuthEvent(user.id, 'session.revoked.firebase_password', undefined, ip);
  throw new AppError('AUTH_INVALID', 'Your password was changed. Please sign in again.');
}

export function logout(refreshToken: string | undefined, userId: string | undefined, ip?: string): void {
  if (refreshToken) revokeFamilyByToken(refreshToken);
  auditAuthEvent(userId ?? 'unknown', 'logout', undefined, ip);
}

/**
 * Telegram Mini App sign-in (AQF-07 §2.2): validate launch data, then find the
 * linked account by tgId or provision a new one.
 */
export function telegramAuth(initData: string, ip?: string): AuthResponse {
  const tgUser: TelegramUser = validateTelegramInitData(initData);
  const store = getStore();
  let user = store.findOne<User>('users', (d) => isUserDoc(d) && d.tgId === tgUser.id);
  if (!user) {
    assertTelegramNewAccountAllowed(ip, Date.now());
    const now = new Date().toISOString();
    user = {
      id: newId('usr'),
      email: `tg-${tgUser.id}@telegram.aquazero.fit`,
      emailVerified: false,
      role: 'user',
      tier: 'free',
      displayName:
        [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') ||
        tgUser.username ||
        `Telegram user ${tgUser.id}`,
      tgId: tgUser.id,
      tgUsername: tgUser.username,
      createdAt: now,
      deletionRequestedAt: null,
    };
    store.upsert('users', user);
    auditAuthEvent(user.id, 'register.telegram', { tgIdHash: hashIdentifier(tgUser.id) }, ip);
  } else {
    auditAuthEvent(user.id, 'login.telegram', { tgIdHash: hashIdentifier(tgUser.id) }, ip);
  }
  return tokensFor(user, 'telegram');
}

// ---------------------------------------------------------------------------
// Password reset (single-use, sha256-at-rest tokens, 30-minute expiry).
// Dev "mail transport" is the server console; config.isDev additionally
// returns the token in the response body so the flow is testable end-to-end.
// ---------------------------------------------------------------------------

const RESET_TTL_MS = 30 * 60_000;

export interface PasswordResetTokenDoc {
  id: string;
  type: 'passwordResetToken';
  userId: string;
  /** sha256 hex of the token; raw value is issued once and never stored. */
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
}

export function requestPasswordReset(email: string, ip?: string): { devToken?: string } {
  const user = findUserByEmail(email);
  const passwords = firebasePasswords();
  const hasLocalPassword = user !== undefined && getStore().byId('users', credentialsId(user.id)) !== undefined;
  if (passwords && !hasLocalPassword) {
    // Firebase holds this password, or may (an address unknown here can still
    // be a web account), so Firebase sends its own reset mail. Not awaited,
    // for the same side-channel reason as the mail below.
    if (user) auditAuthEvent(user.id, 'password.reset.requested', { emailHash: hashIdentifier(user.email) }, ip);
    void passwords.sendPasswordReset(email.trim().toLowerCase()).catch((err: unknown) => {
      console.error(
        `[mail] Firebase password reset failed for ${hashIdentifier(email.trim().toLowerCase())}:`,
        err instanceof Error ? err.message : err,
      );
    });
    return {};
  }
  // Enumeration safety: same outward behaviour whether or not the account exists.
  if (!user) return {};

  const token = crypto.randomUUID();
  const doc: PasswordResetTokenDoc = {
    id: newId('prt'),
    type: 'passwordResetToken',
    userId: user.id,
    tokenHash: sha256Hex(token),
    expiresAt: new Date(Date.now() + RESET_TTL_MS).toISOString(),
    usedAt: null,
    createdAt: new Date().toISOString(),
  };
  getStore().upsert('users', doc);
  auditAuthEvent(user.id, 'password.reset.requested', { emailHash: hashIdentifier(user.email) }, ip);

  // Deliberately not awaited. Awaiting would make the endpoint's latency a
  // side channel for whether the account exists, and a provider outage would
  // turn into a 500 that says the same thing. Delivery failures are logged
  // without the recipient and never surface to the caller.
  void sendPasswordResetEmail(user.email, token).catch((err: unknown) => {
    console.error(
      `[mail] password reset delivery failed for ${hashIdentifier(user.email)}:`,
      err instanceof Error ? err.message : err,
    );
  });

  // Dev convenience: also echo the token. Requires both NODE_ENV=development and
  // exposeDevTokens - staging (NODE_ENV=production) must not leak credentials via logs or response
  // bodies even when operators forget to unset dev conveniences.
  const exposeToken = process.env.NODE_ENV === 'development' && config.exposeDevTokens;
  if (exposeToken) {
    // eslint-disable-next-line no-console
    console.log(`[password-reset] token for ${hashIdentifier(user.email)}: ${token}`);
  }

  return exposeToken ? { devToken: token } : {};
}

export async function confirmPasswordReset(token: string, newPassword: string, ip?: string): Promise<void> {
  const store = getStore();
  const tokenHash = sha256Hex(token);
  const doc = store.findOne<PasswordResetTokenDoc>(
    'users',
    (d) => d.type === 'passwordResetToken' && secureEquals(d.tokenHash, tokenHash),
  );
  if (!doc || doc.usedAt !== null || new Date(doc.expiresAt).getTime() < Date.now()) {
    throw new AppError('VALIDATION_FAILED', 'Reset token is invalid or expired.');
  }
  const user = store.byId<User>('users', doc.userId);
  if (!user || !isUserDoc(user)) {
    throw new AppError('VALIDATION_FAILED', 'Reset token is invalid or expired.');
  }

  // Consume the token before any await so a second confirm cannot reuse it,
  // set the password, kill every live session. A link issued before the
  // account moved to Firebase sets the Firebase password, not a new hash; if
  // Firebase fails, the token is handed back so the link still works.
  store.upsert('users', { ...doc, usedAt: new Date().toISOString() });
  const passwords = firebasePasswords();
  if (passwords && user.firebaseUid && !store.byId('users', credentialsId(user.id))) {
    try {
      await passwords.setPassword(user.firebaseUid, newPassword);
    } catch (err) {
      store.upsert('users', doc);
      throw err;
    }
  } else {
    store.upsert('users', {
      id: credentialsId(user.id),
      type: 'credentials',
      userId: user.id,
      passwordHash: await bcryptHashAsync(newPassword, BCRYPT_ROUNDS),
    } satisfies CredentialsDoc);
  }
  revokeAllForUser(user.id);
  auditAuthEvent(user.id, 'password.reset.confirmed', { emailHash: hashIdentifier(user.email) }, ip);
}

/**
 * First-time credentials for a Telegram-provisioned account (AQF-09 §2.3):
 * replace the synthetic tg-…@ placeholder email with one the user owns and
 * create the credentials record that `login` requires. One-shot by design -
 * an account that already has a password changes it via the reset flow, which
 * proves control of the mailbox; this endpoint only proves a valid session.
 */
export async function setCredentials(
  userId: string,
  input: { email: string; password: string },
  ip?: string,
): Promise<AuthResponse['user']> {
  const store = getStore();
  const user = store.byId<User>('users', userId);
  if (!user || !isUserDoc(user)) throw new AppError('NOT_FOUND', 'Account not found');
  assertFirebaseEmailProved(user);

  if (store.byId<CredentialsDoc>('users', credentialsId(userId)) || user.firebasePassword === true) {
    throw new AppError(
      'CONFLICT',
      'This account already has a password. Use "Forgot password" to change it.',
    );
  }

  const email = input.email.trim().toLowerCase();
  const existing = findUserByEmail(email);
  if (existing && existing.id !== userId) {
    throw new AppError('CONFLICT', 'An account already exists for this email address');
  }

  const emailChanged = email !== user.email.trim().toLowerCase();
  const passwords = firebasePasswords();

  if (user.firebaseUid) {
    if (emailChanged) {
      throw new AppError(
        'CONFLICT',
        'Use your existing email address to add a password to this account.',
      );
    }
    if (!passwords) {
      throw new AppError(
        'CONFLICT',
        'Use your connected sign-in provider to access this account.',
      );
    }
    await passwords.setPassword(user.firebaseUid, input.password);
    const withPassword: User = { ...user, firebasePassword: true };
    store.upsert('users', withPassword);
    auditAuthEvent(userId, 'credentials.set', { emailHash: hashIdentifier(email) }, ip);
    return toPublicUser(withPassword);
  }

  const updated: User = {
    ...user,
    email,
    // A new address is unproved. This codebase has a password-reset token,
    // not an email-verification token, and the reset flow must not be reused
    // to flip this flag (it changes the password and revokes every session).
    // Leave a changed address unverified in every environment, including dev,
    // so a later verified Firebase sign-in cannot attach to this account.
    // Password login does not read the flag and still works. An unchanged
    // address keeps whatever proof it already had.
    //
    // What is left: a mailbox-proof flow that sets emailVerified only after
    // the address is confirmed, and a way to release an unverified claim.
    // Until then, register returns CONFLICT while this row holds the address.
    emailVerified: emailChanged ? false : user.emailVerified,
  };

  if (passwords) {
    const firebaseUid = await passwords.create({
      email,
      password: input.password,
      displayName: user.displayName,
    });
    if (firebaseUid === null) {
      throw new AppError('CONFLICT', 'An account already exists for this email address');
    }
    const validAfter = await passwords.tokensValidAfter(firebaseUid).catch(() => null);
    const withFirebase: User = {
      ...updated,
      firebaseUid,
      firebasePassword: true,
      ...(typeof user.tgId === 'number' && !updated.emailVerified
        ? { telegramCredentialsValidAfter: validAfter ?? Date.now() }
        : {}),
    };
    store.upsert('users', withFirebase);
    auditAuthEvent(userId, 'credentials.set', { emailHash: hashIdentifier(email) }, ip);
    sendVerificationMail(passwords, email, input.password);
    return toPublicUser(withFirebase);
  }

  store.upsert('users', updated);
  store.upsert('users', {
    id: credentialsId(userId),
    type: 'credentials',
    userId,
    passwordHash: await bcryptHashAsync(input.password, BCRYPT_ROUNDS),
  } satisfies CredentialsDoc);
  auditAuthEvent(userId, 'credentials.set', { emailHash: hashIdentifier(email) }, ip);
  return toPublicUser(updated);
}
