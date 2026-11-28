import { motion } from 'framer-motion';

export default function LiquidNavbar({ items, active, onChange }) {
  return (
    <nav className="liquid-nav" aria-label="Main navigation">
      {items.map(({ key, label, icon: Icon }) => {
        const on = active === key;
        return (
          <button
            key={key}
            className={`liquid-item${on ? ' on' : ''}`}
            onClick={() => onChange(key)}
            aria-current={on ? 'page' : undefined}
          >
            {on && (
              <motion.span
                layoutId="liquid-pill"
                className="liquid-pill"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="liquid-content">
              <Icon size={20} strokeWidth={2} />
              <span>{label}</span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}
