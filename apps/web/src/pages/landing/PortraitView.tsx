import { useRef } from 'react';

export function PortraitView({ src, name }: { src: string; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" aria-label={'Enlarge ' + name} className="portrait-open"
        onClick={() => dialog.current?.showModal()}>
        <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
          <path d="M3 10V3h7m4 0h7v7M3 14v7h7m4 0h7v-7" />
        </svg>
      </button>
      <dialog ref={dialog} className="portrait-view" aria-label={name}
        onClick={event => { if (event.currentTarget === event.target) dialog.current?.close(); }}>
        <button type="button" onClick={() => dialog.current?.close()}>Close ×</button>
        <img src={src} alt="" loading="lazy" />
        <p>{name}</p>
      </dialog>
    </>
  );
}
