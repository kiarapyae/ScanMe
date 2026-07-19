import React from 'react';

interface ScanMeLogoProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  iconColor?: string; // Color of the icon container
}

export const ScanMeLogo: React.FC<ScanMeLogoProps> = ({
  size = 64,
  iconColor = '#61907e',
  className = '',
  ...props
}) => {
  // We use a unique ID for the mask to prevent collisions
  const maskId = React.useId().replace(/:/g, '');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} select-none`}
      {...props}
    >
      <defs>
        <mask id={maskId}>
          {/* Main shape container: solid white means fully visible */}
          <rect x="10" y="10" width="80" height="80" rx="22" fill="white" />
          
          {/* Bite marks on outer edges (cut out using black circles) */}
          <circle cx="68" cy="10" r="7" fill="black" />
          <circle cx="90" cy="34" r="7" fill="black" />
          <circle cx="32" cy="90" r="7" fill="black" />
          <circle cx="10" cy="66" r="7" fill="black" />

          {/* Inner graphical elements (cut out from the square) */}
          {/* 1. Fork (top-left) */}
          {/* Fork Handle */}
          <path 
            d="M 45 45 L 36 36" 
            stroke="black" 
            strokeWidth="3.5" 
            strokeLinecap="round" 
          />
          {/* Fork Base / Head */}
          <path 
            d="M 39 39 Q 34 34 32 37 L 27 32 Q 25 30 27 28" 
            stroke="black" 
            strokeWidth="3" 
            strokeLinecap="round" 
            fill="none" 
          />
          {/* Fork Tines */}
          <path d="M 27 28 L 21 22" stroke="black" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 31 32 L 25 26" stroke="black" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 35 36 L 29 30" stroke="black" strokeWidth="2.5" strokeLinecap="round" />

          {/* 2. Pestle/Stamp / Shaker (center-right) */}
          {/* A cool culinary shaker / pestle / stamp representation */}
          <path
            d="M 52 47 L 57 52 C 60 55 64 55 67 52 C 70 49 70 45 67 42 L 56 31 C 53 28 49 28 46 31 C 43 34 43 38 46 41 Z"
            fill="black"
          />
          {/* Stamp/pestle base handle line */}
          <path
            d="M 48 44 L 58 54"
            stroke="black"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* 3. Small diagonal line (knife/slit) */}
          <line x1="51" y1="41" x2="61" y2="31" stroke="black" strokeWidth="3" strokeLinecap="round" />

          {/* 4. Abstract background circles (dining dots) */}
          <circle cx="78" cy="30" r="4.5" fill="black" />
          <circle cx="43" cy="54" r="6" fill="black" />
          <circle cx="29" cy="66" r="4" fill="black" />
          <circle cx="50" cy="66" r="4.5" fill="black" />
        </mask>
      </defs>

      {/* Render the masked shape with the custom background color */}
      <rect x="0" y="0" width="100" height="100" fill={iconColor} mask={`url(#${maskId})`} />
    </svg>
  );
};

interface ScanMeBrandProps {
  size?: number;
  showText?: boolean;
  theme?: 'dark' | 'light' | 'sage';
  className?: string;
}

export const ScanMeBrand: React.FC<ScanMeBrandProps> = ({
  size = 48,
  showText = true,
  theme = 'light',
  className = '',
}) => {
  const isDarkBg = theme === 'dark';
  const isSageBg = theme === 'sage';

  let containerClass = 'flex flex-col items-center justify-center';
  let iconColor = '#61907e'; // Sage green
  let textColor = 'text-[#61907e]';

  if (isDarkBg) {
    containerClass += ' bg-[#121E1C] p-6 rounded-3xl border border-[#1d2f2c]/50';
    iconColor = '#61907e';
    textColor = 'text-[#61907e]';
  } else if (isSageBg) {
    containerClass += ' bg-[#61907e] p-6 rounded-3xl';
    iconColor = '#121E1C';
    textColor = 'text-[#121E1C]';
  }

  return (
    <div className={`${containerClass} ${className}`}>
      <ScanMeLogo size={size} iconColor={iconColor} />
      {showText && (
        <span 
          className={`mt-3 font-sans font-black tracking-widest text-center uppercase ${textColor}`}
          style={{
            fontSize: `${size * 0.28}px`,
            letterSpacing: '0.15em',
          }}
        >
          scanme
        </span>
      )}
    </div>
  );
};
