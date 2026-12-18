import { PanelsTopLeft } from 'lucide-react';
import { useId } from 'react';

export const styles = ['Apple', 'Linear', 'Notion', 'Vercel', 'Material', '专业桌面'] as const;
export type Style = (typeof styles)[number];

export function LabMark() {
  return <svg className="lab-mark" width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden>
    <path d="M3 20 17 13a2.3 2.3 0 0 1 2 0l14 7q2 1 0 2L19 29.5a2.1 2.1 0 0 1-2 0L3 22q-2-1 0-2" fill="#2E48D5" transform="translate(0 4)"/>
    <path d="M3 17 17 10a2.3 2.3 0 0 1 2 0l14 7q2 1 0 2L19 26.5a2.1 2.1 0 0 1-2 0L3 19q-2-1 0-2" fill="#526CF3"/>
    <path d="M3 10 17 2.7a2.3 2.3 0 0 1 2 0L33 10q2 1 0 2L19 19.4a2.1 2.1 0 0 1-2 0L3 12q-2-1 0-2" fill="url(#lab)"/>
    <defs><linearGradient id="lab" x1="26" y1="4" x2="7" y2="20" gradientUnits="userSpaceOnUse"><stop stopColor="#99BDFF"/><stop offset="1" stopColor="#627FFF"/></linearGradient></defs>
  </svg>;
}

export function Mark({ style }: { style: Style }) {
  const body = {
    Apple: <path fill="currentColor" d="M17.2 1c.2 1.5-.6 3-1.5 3.9-.9 1-2.3 1.7-3.7 1.6-.2-1.4.6-2.9 1.5-3.8C14.4 1.8 16 .98 17.2 1zM21.1 17.2c-.5 1.3-1 2.1-1.7 3.1-1 1.4-2 2.8-3.6 2.8-1.4 0-2-1-3.9-1-1.8 0-2.5 1-3.9 1-1.5 0-2.6-1.4-3.6-2.8-2.7-4-3.1-8.6-1.5-11.1 1.1-1.7 2.8-2.6 4.6-2.6 1.6 0 3.1 1 4.1 1 1 0 2.9-1.2 4.8-1.2 1.1 0 3.3.4 4.5 2.4-3.9 2.1-3.3 7 0.2 8.4Z"/>,
    Linear: <path fill="currentColor" d="M2.5 6.5A11 11 0 0 1 17.5 21.5L2.5 6.5ZM1.7 8.2l14.1 14.1q-1.2.48-2.54.61L1.09 10.74Q1.2 9.39 1.7 8.2Zm-.64 4.88 9.86 9.86q-2.31-.18-4.15-1.26l-4.45-4.45q-1.06-1.87-1.26-4.15Z"/>,
    Notion: <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="m1.8 3.2 15.4-1.5 5 3.3v16.3l-16 1-4.4-3.5z"/><path d="M1.8 3.2 6.1 6.4 22.2 5M6.1 6.4v15.9"/><path strokeWidth="1.85" d="M10.3 19V9.4l1.3-.1 6.3 9V8.5M8.8 9.5l2.8-.2m4.6-.7 3.2-.3M8.9 19.1l3.3-.3"/></g>,
    Vercel: <path d="M12 2 24 22H0Z" fill="currentColor"/>,
    Material: <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10.7"/><path d="M4.6 19.4V4.6h14.8v14.8L12 5z"/>
    </g>,
    专业桌面: null
  }[style];
  return body ? <svg className="brand-glyph" width="18" height="18" viewBox="0 0 24 24" aria-hidden>{body}</svg> : <PanelsTopLeft className="brand-glyph"/>;
}

export function PhotoIcon() {
  const id = useId();
  return <svg className="photo-icon" viewBox="0 0 56 56" fill="none" aria-hidden>
    <defs>
      <linearGradient id={id} x1="0" x2="0.18" y1="0" y2="1"><stop stopColor="#62C6FF"/><stop offset=".5" stopColor="#2390FE"/><stop offset="1" stopColor="#0860EB"/></linearGradient>
    </defs>
    <rect x="1" y="1" width="54" height="54" rx="14" fill={'url(#'+id+')'}/>
    <rect x="1.6" y="1.6" width="52.8" height="52.8" rx="13.5" stroke="white" strokeOpacity=".25" strokeWidth="1.2"/>
    <rect x="9.7" y="14.5" width="30.5" height="24.5" rx="4.8" fill="#D4EDFF" fillOpacity=".78" transform="rotate(-12 24 27)"/>
    <rect x="14.5" y="18.5" width="31" height="24.5" rx="4.5" fill="#2585F7" stroke="white" strokeWidth="2.5"/>
    <circle cx="23" cy="26" r="3" fill="white"/>
    <path d="m15 37 7-5.6q1.8-1.4 3.3 0l3.1 2.8 7.3-7.7q1.6-1.8 3.3 0l6.5 7.4V39q0 4-4.5 4H19q-4 0-4-4Z" fill="white"/>
  </svg>;
}
