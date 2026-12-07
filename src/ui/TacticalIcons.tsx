import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

const baseProps = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className,
  'aria-hidden': true as const,
});

export const IconShieldCore: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <polygon points="12,2.5 20,7 20,17 12,21.5 4,17 4,7" />
    <circle cx="12" cy="12" r="3.2" fill="currentColor" fillOpacity="0.28" />
  </svg>
);

export const IconShard: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <polygon points="12,2 19,10 12,22 5,10" fill="currentColor" fillOpacity="0.2" />
    <path d="M5 10h14M12 2l2.5 8L12 22" strokeWidth="1.2" />
  </svg>
);

export const IconSkillTree: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="5" r="2.2" />
    <circle cx="6" cy="18" r="2.2" />
    <circle cx="18" cy="18" r="2.2" />
    <path d="M12 7.2v4.3l-4.8 4.6M12 11.5l4.8 4.6" />
  </svg>
);

export const IconOverclock: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <polygon points="13,2 4.5,13.5 11.5,13.5 10.5,22 19.5,10.5 12.5,10.5" fill="currentColor" fillOpacity="0.22" />
  </svg>
);

export const IconFusion: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="8" cy="12" r="4.5" />
    <circle cx="16" cy="12" r="4.5" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
  </svg>
);

export const IconExtract: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 16V4M7.5 8.5L12 4l4.5 4.5" />
    <path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" />
  </svg>
);

export const IconPause: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="6" y="4.5" width="4" height="15" rx="0.8" fill="currentColor" fillOpacity="0.25" />
    <rect x="14" y="4.5" width="4" height="15" rx="0.8" fill="currentColor" fillOpacity="0.25" />
  </svg>
);

export const IconVolumeOn: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <polygon points="4,9.5 8.5,9.5 13.5,5 13.5,19 8.5,14.5 4,14.5" fill="currentColor" fillOpacity="0.2" />
    <path d="M16.8 8.8a4.8 4.8 0 0 1 0 6.4M19.5 6.2a8.2 8.2 0 0 1 0 11.6" />
  </svg>
);

export const IconVolumeOff: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <polygon points="4,9.5 8.5,9.5 13.5,5 13.5,19 8.5,14.5 4,14.5" />
    <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" />
  </svg>
);

export const IconDrawer: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M4 7h16M4 12h16M4 17h16" />
    <circle cx="9" cy="7" r="1.5" fill="currentColor" />
    <circle cx="15" cy="12" r="1.5" fill="currentColor" />
    <circle cx="11" cy="17" r="1.5" fill="currentColor" />
  </svg>
);

export const IconCrosshair: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="5.5" />
    <path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5" />
  </svg>
);

export const IconRadar: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.2" strokeOpacity="0.55" />
    <path d="M12 12l5.8-5.8" />
    <circle cx="12" cy="12" r="1.3" fill="currentColor" />
  </svg>
);

export const IconZoomIn: React.FC<IconProps> = ({ size = 13, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 6v12M6 12h12" />
  </svg>
);

export const IconZoomOut: React.FC<IconProps> = ({ size = 13, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M6 12h12" />
  </svg>
);

export const IconStudio: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <polygon points="12,3 20.5,8 20.5,16 12,21 3.5,16 3.5,8" />
    <path d="M12 3v9m0 0l8.5-4M12 12L3.5 8M12 12v9" strokeOpacity="0.7" />
  </svg>
);

export const IconFullscreen: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </svg>
);

export const IconTheater: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="3" y="5" width="18" height="14" rx="1.5" />
    <path d="M7 9h10M7 15h10" strokeOpacity="0.6" />
  </svg>
);

export const IconCodex: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4z" />
    <path d="M8 8h8M8 12h6" />
  </svg>
);

export const IconSettings: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
  </svg>
);

export const IconKeyboard: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="2.5" y="6" width="19" height="12" rx="1.8" />
    <path d="M6 10h2M10 10h2M14 10h4M7 14h10" />
  </svg>
);

export const IconCloud: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M7 18h10.5a3.5 3.5 0 0 0 .6-6.95A5.5 5.5 0 0 0 7.4 9.2 4 4 0 0 0 7 18z" />
  </svg>
);

export const IconInfo: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </svg>
);

export const IconSliders: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M4 6h16M4 12h16M4 18h16" />
    <circle cx="8" cy="6" r="2" fill="var(--sb-bg)" />
    <circle cx="16" cy="12" r="2" fill="var(--sb-bg)" />
    <circle cx="10" cy="18" r="2" fill="var(--sb-bg)" />
  </svg>
);
