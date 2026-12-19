export function LabMark() {
  return <svg className="lab-mark" width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden>
    <path d="M3 20 17 13a2.3 2.3 0 0 1 2 0l14 7q2 1 0 2L19 29.5a2.1 2.1 0 0 1-2 0L3 22q-2-1 0-2" fill="#2E48D5" transform="translate(0 4)"/>
    <path d="M3 17 17 10a2.3 2.3 0 0 1 2 0l14 7q2 1 0 2L19 26.5a2.1 2.1 0 0 1-2 0L3 19q-2-1 0-2" fill="#526CF3"/>
    <path d="M3 10 17 2.7a2.3 2.3 0 0 1 2 0L33 10q2 1 0 2L19 19.4a2.1 2.1 0 0 1-2 0L3 12q-2-1 0-2" fill="url(#lab)"/>
    <defs><linearGradient id="lab" x1="26" y1="4" x2="7" y2="20" gradientUnits="userSpaceOnUse"><stop stopColor="#99BDFF"/><stop offset="1" stopColor="#627FFF"/></linearGradient></defs>
  </svg>;
}
