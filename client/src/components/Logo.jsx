export function LogoMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="logo-mark">
      <circle cx="12" cy="16" r="9" fill="#d81b5a" />
      <circle cx="20" cy="16" r="9" fill="#3c3a8f" style={{ mixBlendMode: 'multiply' }} />
    </svg>
  );
}

export default function Logo({ href = '#home' }) {
  return (
    <a className="logo" href={href} aria-label="GoTogether, về trang chủ">
      <LogoMark />
      <span>GoTogether</span>
    </a>
  );
}
