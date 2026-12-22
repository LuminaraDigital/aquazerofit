import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MarketingPage } from './Page';
import pages from './whitePaper.json';
import './whitePaper.css';

export default function WhitePaper() {
  const [params, setParams] = useSearchParams();
  const requested = Number(params.get('page'));
  const number = Number.isInteger(requested) && requested >= 1 && requested <= pages.length ? requested : 1;
  const page = pages[number - 1];
  const [backward, setBackward] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const turn = useCallback((next: number) => {
    if (next < 1 || next > pages.length || next === number) return;
    setBackward(next < number);
    setParams(next === 1 ? {} : { page: String(next) }, { replace: true });
  }, [number, setParams]);

  useEffect(() => {
    window.scrollTo(0, 0);
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLSelectElement) return;
      if (event.key === 'ArrowRight') turn(number + 1);
      if (event.key === 'ArrowLeft') turn(number - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [turn]);

  return (
    <MarketingPage path="/white-paper">
      <section className="paper-reader" aria-label="Interactive white paper">
        <div className="paper-toolbar">
          <h1 className="font-heading text-xl sm:text-2xl font-bold">White Paper</h1>
          <button className="ml-auto min-h-[44px] text-sm font-semibold text-primary" aria-pressed={zoomed}
            onClick={() => setZoomed(!zoomed)}>{zoomed ? 'Fit page' : 'Zoom +'}</button>
          <a className="azf-cta-text inline-flex min-h-[44px] items-center rounded-xl bg-primary-fixed-dim px-2 sm:px-4 text-sm font-semibold"
            href="/AquaZeroFit-White-Paper.pdf" download>Download PDF ↓</a>
        </div>
        <div className={zoomed ? 'paper-stage paper-zoom' : 'paper-stage'}>
          <div
            key={number}
            className={backward ? 'paper-sheet paper-back' : 'paper-sheet'}
            onTouchStart={({ touches }) => {
              touch.current = !zoomed && touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
            }}
            onTouchEnd={({ changedTouches }) => {
              if (!touch.current) return;
              const dx = changedTouches[0].clientX - touch.current.x;
              const dy = changedTouches[0].clientY - touch.current.y;
              touch.current = null;
              if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) turn(number + (dx < 0 ? 1 : -1));
            }}
          >
            <img src={`/white-paper-pages/${number}.webp`} alt="" width="1200" height="1700" draggable={false} />
            <p className="sr-only">{page.text}</p>
            {!zoomed && number > 1 && <button className="paper-edge left-0" aria-label="Turn back" tabIndex={-1} onClick={() => turn(number - 1)} />}
            {!zoomed && number < pages.length && <button className="paper-edge right-0" aria-label="Turn forward" tabIndex={-1} onClick={() => turn(number + 1)} />}
            {page.links.map(({ target, label, bounds: [x, y, w, h] }) => {
              const style = { left: x + '%', top: y + '%', width: w + '%', height: h + '%' };
              return typeof target === 'number' ? (
                <button key={label} className="paper-link" style={style} aria-label={label} onClick={() => turn(target)} />
              ) : (
                <a key={label} className="paper-link" style={style} aria-label={label} href={target} />
              );
            })}
          </div>
        </div>
        <div className="paper-controls">
          <button aria-label="Previous page" disabled={number === 1} onClick={() => turn(number - 1)}>←</button>
          <div className="min-w-0 text-center">
            <span className="text-xs text-primary" aria-live="polite">Page {number} of {pages.length}</span>
            <select aria-label="Jump to page" value={number} onChange={e => turn(Number(e.target.value))}>
              {pages.map(({ title }, i) => <option value={i + 1} key={title}>{i + 1}. {title}</option>)}
            </select>
          </div>
          <button aria-label="Next page" disabled={number === pages.length} onClick={() => turn(number + 1)}>→</button>
        </div>
      </section>
    </MarketingPage>
  );
}
