import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import './campaign.css';
import { useSeo } from '../../lib/seo';
import { AppCtas, Footer, TopBar } from './Chrome';
import { prefersReducedMotion, useHashScroll } from './motion';
import { CoachDemo, Gallery, Safety, Split, WaysIn } from './LandingSections';
import { COACHES, coachById } from '@aquazerofit/shared';
import { TrainingDay } from './TrainingDay';

function IntroReelDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduced = prefersReducedMotion();
  const src =
    typeof window !== 'undefined' && window.innerHeight > window.innerWidth
      ? '/intro/intro-916.mp4'
      : '/intro/intro-169.mp4';

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const video = videoRef.current;

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    closeBtnRef.current?.focus();

    return () => {
      if (video && typeof video.pause === 'function') {
        try {
          video.pause();
        } catch {
          // jsdom / detached media element
        }
      }
      if (dialog.open) {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-label="AquaZeroFit 14-second brand reel"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(92vw,56rem)] rounded-card border border-outline/70 bg-surface-container-lowest p-0 text-on-surface backdrop:bg-black/85"
    >
      <div className="flex items-center justify-between border-b border-outline-variant/60 px-4 py-3">
        <span className="stat-label text-primary">AquaZeroFit · 14s Brand Reel</span>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-outline/80 px-3.5 text-[13px] font-semibold text-on-surface transition-colors hover:border-primary hover:text-primary"
        >
          Close
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            close
          </span>
        </button>
      </div>
      <video
        ref={videoRef}
        src={src}
        className="max-h-[75dvh] w-full bg-black object-contain"
        controls
        autoPlay={!reduced}
        muted
        playsInline
      />
    </dialog>
  );
}

const featured = [
  ['akin', 'workouts'],
  ['rhys', 'progress'],
  ['bjorn', 'dashboard'],
  ['leon', 'workouts'],
  ['jisu', 'nutrition'],
].map(([id, screen]) => ({ coach: coachById(id)!, screen }));

function Hero({
  onOpenReel,
  reelTriggerRef,
}: {
  onOpenReel: () => void;
  reelTriggerRef: React.RefObject<HTMLButtonElement>;
}) {

  const [selected, setSelected] = useState(0);
  const { coach, screen } = featured[selected];
  return (
    <section className="camp" aria-label="AquaZeroFit training and nutrition">
      <div className="camp-cover">
        <div className="camp-intro">
          <p className="camp-kicker">MMA-inspired fitness &amp; nutrition</p>
          <h1>Every day is <br />fight camp<span>.</span></h1>
          <p className="camp-summary">
            Log meals by photo, train at home and track your progress with {COACHES.length} AI fighter coaches. Start in the browser or get the Android app on Google Play.
          </p>
          <AppCtas placement="hero" />
          <button type="button" className="camp-reel" ref={reelTriggerRef} onClick={onOpenReel}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="11" stroke="currentColor" strokeWidth="1.5" />
              <path d="M10 7.5v9l7-4.5z" fill="currentColor" />
            </svg>
            Watch 14s reel
          </button>
        </div>
        <div className="camp-photo" data-fighter={coach.id}>
          <div className="camp-disc" />
          <img className="camp-athlete" src={coach.id === 'akin' ? '/campaign/akin.webp' : '/coaches/' + coach.id + '/portrait-hd.webp'} alt={coach.name} />
          <img className="camp-phone" src={'/screenshots/' + screen + '@2x.webp'}
            width="780" height="1688" alt={'AquaZeroFit Android app, ' + screen + ' screen'} />
        </div>
      </div>
      <div className="camp-switch">
        <div className="camp-choices" role="group" aria-label="Featured AI coaches">
          {featured.map(({ coach: item }, i) => (
            <button key={item.id} aria-label={item.name} type="button" aria-pressed={selected === i}
              onClick={() => setSelected(i)} aria-controls="camp-drill">
              <span className="camp-face"><img src={item.art.avatar} alt="" /></span>
              <span>{item.name.split(' ')[0]}<small>{item.discipline.split(/ · | [-—] /)[0]}</small></span>
            </button>
          ))}
        </div>
        <div className="camp-drill" id="camp-drill" aria-live="polite">
          <p><strong>{coach.name} “{coach.ringName}”</strong> {coach.tagline}</p>
          <Link to="/aqua-coach#roster">Explore fighter coaches ↗</Link>
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  useSeo('/');
  useHashScroll();
  const [reelOpen, setReelOpen] = useState(false);
  const reelTriggerRef = useRef<HTMLButtonElement>(null);

  const closeReel = () => {
    setReelOpen(false);
    requestAnimationFrame(() => reelTriggerRef.current?.focus());
  };

  return (
    <div className="campaign relative min-h-screen overflow-x-clip bg-surface text-on-surface">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
      >
        Skip to content
      </a>

      <TopBar onLanding />

      <main id="main">
        <Hero onOpenReel={() => setReelOpen(true)} reelTriggerRef={reelTriggerRef} />


        <div className="mx-auto max-w-[1240px] space-y-[clamp(5rem,3.5rem+5.5vw,8.5rem)] px-5 pb-[clamp(5rem,3.5rem+5.5vw,7.5rem)] sm:px-8">
          <Gallery />
          <Split />
          <TrainingDay />
          <CoachDemo />
          <Safety />
          <WaysIn />
        </div>
      </main>

      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <Footer onLanding />
      </div>

      <IntroReelDialog open={reelOpen} onClose={closeReel} />
    </div>
  );
}
