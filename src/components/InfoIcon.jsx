/** The one "i" glyph of the app: the header's technical-information menu and
 * every InfoHint draw this same outline, so they read as one control. */
export default function InfoIcon({size=15,className=''}){
  return <svg className={`gwmlInfoIcon ${className}`.trim()} aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.25"/>
    <path d="M8 7.5v3.25" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round"/>
    <circle cx="8" cy="5.25" r=".75" fill="currentColor"/>
  </svg>
}
