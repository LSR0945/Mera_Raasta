import { Link } from 'react-router-dom';

export default function Logo({ size = 'default', className = '', theme = 'light' }) {
  const sizes = {
    small: { box: 'w-8 h-8', icon: 'w-4 h-4', text: 'text-base' },
    default: { box: 'w-9 h-9', icon: 'w-5 h-5', text: 'text-xl' },
    large: { box: 'w-11 h-11', icon: 'w-6 h-6', text: 'text-2xl' },
  };
  const s = sizes[size] || sizes.default;
  const wordColor = theme === 'dark' ? 'text-white' : 'text-zinc-900';

  return (
    <Link to="/" className={`inline-flex items-center gap-2.5 group ${className}`}>
      <div className={`${s.box} bg-gradient-to-br from-emerald-600 to-teal-600 rounded-xl flex items-center justify-center shadow-sm shadow-emerald-600/20 group-hover:scale-105 transition-transform duration-200`}>
        <svg className={`${s.icon} text-white`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19L8 5" />
          <path d="M16 5L20 19" />
          <path d="M4 19H20" />
          <circle cx="12" cy="12" r="2" fill="currentColor" />
          <path d="M12 6V10" />
        </svg>
      </div>
      <span className={`${s.text} font-extrabold tracking-tight ${wordColor}`}>
        Raasta
      </span>
    </Link>
  );
}
