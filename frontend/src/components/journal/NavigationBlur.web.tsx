import type { CSSProperties } from 'react';

const glass: CSSProperties = {
  position: 'absolute',
  inset: 0,
  borderRadius: 'inherit',
  pointerEvents: 'none',
  backdropFilter: 'blur(16px) saturate(145%)',
  WebkitBackdropFilter: 'blur(16px) saturate(145%)',
};

export function NavigationBlur() {
  return <div aria-hidden="true" style={glass} />;
}
