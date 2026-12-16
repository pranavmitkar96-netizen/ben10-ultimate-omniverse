interface IconProps {
  name: string;
  size?: number;
  className?: string;
}

const PATHS: Record<string, string[]> = {
  pause: ['M9 5v14', 'M15 5v14'],
  play: ['M8 5l11 7-11 7z'],
  map: ['M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z', 'M9 4v14', 'M15 6v14'],
  mission: ['M8 4h8v3H8z', 'M6 6H4v15h16V6h-2', 'M8 11h8', 'M8 15h5'],
  trophy: ['M8 4h8v5a4 4 0 0 1-8 0z', 'M8 5H4v2a4 4 0 0 0 4 4', 'M16 5h4v2a4 4 0 0 1-4 4', 'M12 13v4', 'M8 21h8', 'M10 17h4v4h-4z'],
  settings: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 13.7H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  alien: ['M12 3c4 0 7 3 7 7 0 5-3 11-7 11S5 15 5 10c0-4 3-7 7-7z', 'M9 10h.01', 'M15 10h.01', 'M9 15c1.5 1 4.5 1 6 0'],
  save: ['M4 4h13l3 3v13H4z', 'M8 4v6h8V4', 'M8 14h8v6H8z'],
  home: ['M3 11l9-8 9 8', 'M5 10v10h14V10'],
  sword: ['M4 20l6-6', 'M14 4l6 6-8 8-3 1 1-3z', 'M13 7l4 4'],
  jump: ['M12 20V5', 'M6 11l6-6 6 6'],
  dodge: ['M4 12h10', 'M10 8l4 4-4 4', 'M18 5v14'],
  shield: ['M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'],
  spark: ['M13 2L4 14h6l-1 8 9-12h-6z'],
  lock: ['M6 10h12v10H6z', 'M9 10V7a3 3 0 0 1 6 0v3'],
  check: ['M4 12l5 5L20 6'],
  star: ['M12 3l2.7 5.6 6.3.9-4.5 4.4 1 6.1-5.5-2.9-5.5 2.9 1-6.1L3 9.5l6.3-.9z'],
  core: ['M12 2l7 10-7 10-7-10z'],
  arrow: ['M5 12h14', 'M13 6l6 6-6 6'],
  download: ['M12 3v12', 'M7 10l5 5 5-5', 'M5 21h14'],
  android: [
    'M7 9h10v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z',
    'M7 9a5 5 0 0 1 10 0',
    'M9 6L8 4',
    'M15 6l1-2',
    'M10 12h.01',
    'M14 12h.01',
  ],
  globe: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M3 12h18', 'M12 3a15 15 0 0 1 0 18', 'M12 3a15 15 0 0 0 0 18'],
  package: ['M12 3l8 4.5v9L12 21l-8-4.5v-9z', 'M4 7.5l8 4.5 8-4.5', 'M12 12v9'],
  reset: ['M4 12a8 8 0 1 0 2-5', 'M4 4v5h5'],
  sound: ['M5 9v6h4l5 4V5L9 9z', 'M17 8a5 5 0 0 1 0 8'],
  heart: ['M12 21s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z'],
  bolt: ['M13 2L4 14h6l-1 8 9-12h-6z'],
  info: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 11v6', 'M12 7h.01'],
  mail: ['M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z', 'M4 4l16 8-16 8z'],
  question: ['M1 21h22L12 2 1 21zm12-3h7v2h-7zm0-8v-2c0-1.1-.9-2-2-2s-2 .9-2 2v2c-1 0-2 .3-2 .7v1c0 .5.2 1 .7 1.3L12 18l-2.7 1.3c-.5-.4-.7-.8-.7-1.3v-1c0-.5-.2-1-.7-1.3-1 0-2-.3-2-.7v-4c0-1.1.9-2 2-2a2 2 0 0 1 2 2v2c0 .5.2 1 .7 1.3L12 18l-2.7-1.3C9.3 16.1 9 15.6 9 15v-1c0-.5.2-1 .7-1.3.5-.4 1-.3 1.3-.3h2c.5 0 .9.1 1.3.3L12 16l2.7-1.3c.2-.1.3-.4.3-.7v-4c0-1.1-.9-2-2-2s-2 .9-2 2a2 2 0 0 0 2 2h2c.5 0 .9-.1 1.3-.3L12 14l-2.7 1.3c-.4-.3-.7-.8-.7-1.3'],
};

export function Icon({ name, size = 18, className }: IconProps) {
  const paths = PATHS[name] ?? PATHS.info;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
