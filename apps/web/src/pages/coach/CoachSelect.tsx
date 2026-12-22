/**
 * Character select.
 *
 * Locked coaches are shown, not hidden. A ladder you cannot see is a ladder
 * nobody climbs, and the requirement under a locked portrait ("Reach level 5")
 * is the only place the progression system explains what it is for.
 *
 * Every locked coach carries two doors and the earned one is always listed
 * first. That ordering is a product commitment, not a layout accident: the
 * Stars price is a shortcut past a door that is already open to everyone, and
 * a screen that leads with the price teaches the opposite.
 */
import './CoachSelect.css';
import { useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { bondLevelForXp, type CoachEntitlement } from '@aquazerofit/shared';
import { AppHeader } from '@/components/ui/AppHeader';
import { BottomNav } from '@/components/ui/BottomNav';
import { ErrorState } from '@/components/ui/ErrorState';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { SecondaryButton } from '@/components/ui/SecondaryButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { LevelBar } from '@/components/progress/LevelBar';
import { CoachPortrait } from '@/components/coach/CoachAvatar';
import { useToast } from '@/components/ui/Toast';
import {
  useCoachRoster,
  usePurchaseCoach,
  useSelectCoach,
  type CoachCardData,
} from '@/lib/queries';
import { canPayWithStars, haptic, openStarsInvoice } from '@/lib/telegram';

export default function CoachSelect() {
  const navigate = useNavigate();
  const toast = useToast();
  const roster = useCoachRoster();
  const select = useSelectCoach();
  const purchase = usePurchaseCoach();
  const [busyCoachId, setBusyCoachId] = useState<string | null>(null);

  const entitlementOf = (coachId: string): CoachEntitlement | undefined =>
    roster.data?.entitlements.find((e) => e.coachId === coachId);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'All' | 'Unlocked' | 'Locked'>('All');
  const query = search.trim().toLowerCase();
  const visible = (roster.data?.roster ?? []).filter((coach) => {
    const unlocked = entitlementOf(coach.id)?.unlocked ?? false;
    if (filter !== 'All' && unlocked !== (filter === 'Unlocked')) return false;
    return [coach.name, coach.ringName, coach.discipline, coach.voiceWord, coach.domain]
      .some((value) => value.toLowerCase().includes(query));
  });

  async function onSelect(coach: CoachCardData) {
    if (coach.id === roster.data?.activeCoachId) {
      navigate('/coach');
      return;
    }
    setBusyCoachId(coach.id);
    try {
      await select.mutateAsync(coach.id);
      haptic('success');
      toast.show(`${coach.name} is in your corner.`);
      navigate('/coach');
    } catch {
      toast.show('Could not switch coach. Please try again.');
    } finally {
      setBusyCoachId(null);
    }
  }

  async function onPurchase(coach: CoachCardData) {
    if (!canPayWithStars()) {
      toast.show('Open AquaZeroFit in Telegram to unlock with Stars.');
      return;
    }
    setBusyCoachId(coach.id);
    try {
      const { invoiceLink } = await purchase.mutateAsync(coach.id);
      const status = await openStarsInvoice(invoiceLink);
      if (status === 'paid') {
        haptic('success');
        toast.show(`${coach.name} unlocked. Welcome to the corner.`);
        // Telegram confirms to the client before our webhook has necessarily
        // landed, so the entitlement may still be a moment away. Refetching is
        // what closes that gap; the roster is the source of truth, not the
        // client's optimism about a payment it did not process.
        await roster.refetch();
      } else if (status === 'pending') {
        toast.show('Payment is still processing — your coach will appear shortly.');
      } else if (status === 'failed') {
        toast.show('That purchase could not be completed.');
      }
    } catch {
      toast.show('Could not start the purchase. Please try again.');
    } finally {
      setBusyCoachId(null);
    }
  }

  return (
    <div className="pb-24">
      <AppHeader />

      <main className="corner-picker mx-auto max-w-[1240px] px-container-margin">
        <header className="corner-heading">
          <h1 className="font-heading text-4xl font-semibold tracking-tight">Your corner</h1>
          {roster.data && <LevelBar experience={roster.data.experience} />}
        </header>

        {roster.isPending && (
          <div className="corner-grid">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-64 w-full rounded-2xl" />
            ))}
          </div>
        )}

        {roster.isError && (
          <ErrorState
            message="We couldn't load the coach roster."
            retry={() => void roster.refetch()}
          />
        )}

        {roster.data && (
          <>
            <div className="corner-tools">
              <div role="group" aria-label="Coach availability" className="corner-filters">
                {(['All', 'Unlocked', 'Locked'] as const).map((option) => (
                  <button key={option} type="button" aria-pressed={filter === option}
                    onClick={() => setFilter(option)}>
                    {option} {option === 'All' && roster.data.roster.length}
                  </button>
                ))}
              </div>
              <label className="corner-search">
                <span className="material-symbols-outlined" aria-hidden="true">search</span>
                <input type="search" aria-label="Search by name, style or personality"
                  placeholder="Name, style or personality" value={search}
                  onChange={(event) => setSearch(event.target.value)} />
              </label>
            </div>

            {visible.length === 0 && (
              <div className="py-12 text-center" role="status">
                <p>No coaches match your filters.</p>
                <button type="button" className="p-3 text-primary" onClick={() => {
                  setSearch('');
                  setFilter('All');
                }}>Show all coaches</button>
              </div>
            )}
            <div className="corner-grid">
              {visible.map((coach) => {
                const entitlement = entitlementOf(coach.id);
                const active = coach.id === roster.data.activeCoachId;
                const unlocked = entitlement?.unlocked ?? false;
                const busy = busyCoachId === coach.id;

                return (
                  <article
                    key={coach.id}
                    className="corner-card"
                    data-active={active}
                    data-locked={!unlocked}
                    style={{ '--fighter': coach.colour } as CSSProperties}
                  >
                    <div className="corner-art">
                      <CoachPortrait art={coach.art} name={coach.name} colour={coach.colour}
                        className="corner-portrait" />
                      {active && (
                        <span className="corner-status">
                          <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
                          In your corner
                        </span>
                      )}
                      {!unlocked && (
                        <span className="corner-status">
                          <span className="material-symbols-outlined" aria-hidden="true">lock</span>
                          Locked
                        </span>
                      )}
                    </div>
                    <div className="corner-profile">
                      <p className="corner-alias font-heading">{coach.ringName}</p>
                      <h2 className="font-heading">{coach.name}</h2>
                      <p className="corner-style">{coach.discipline.split(/ [-—] /)[0]}</p>
                      <p className="corner-voice">
                        <strong>{coach.voiceWord}</strong> “{coach.tagline}”
                      </p>
                      <p className="corner-domain">{coach.domain}</p>

                      {unlocked && entitlement && entitlement.bondXp > 0 && (
                        <p className="text-[11px] text-[#aabdc4] mt-1.5 tabular-nums">
                          Bond {bondLevelForXp(entitlement.bondXp)} ·{' '}
                          {entitlement.bondXp.toLocaleString()} XP together
                        </p>
                      )}

                      <div className="corner-action">
                        {unlocked ? (
                          <PrimaryButton
                            aria-label={active ? "Open chat with " + coach.name : "Choose " + coach.name}
                            onClick={() => void onSelect(coach)}
                            disabled={busy}
                            className="w-full text-sm py-2"
                          >
                            {active ? 'Open chat' : busy ? 'Switching…' : 'Choose'}
                          </PrimaryButton>
                        ) : (
                          <div className="space-y-1.5">
                            <p className="text-xs text-[#c7d7dd] text-center">
                              {coach.unlock.kind === 'earned' ? coach.unlock.label : ''}
                            </p>
                            {entitlement?.starsPrice != null && roster.data.starsAvailable && (
                              <SecondaryButton
                                onClick={() => void onPurchase(coach)}
                                disabled={busy}
                                className="w-full text-sm py-2"
                              >
                                {busy ? 'Opening…' : `Unlock now · ${entitlement.starsPrice} ⭐`}
                              </SecondaryButton>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <p className="text-xs text-on-surface-variant/60 mt-5 leading-relaxed">
              You earn XP for logging, training, hydrating and resting. Calorie targets, allergen filtering and
              every safety boundary are computed the same way whoever is in your corner.
            </p>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
