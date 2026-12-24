import React from "react";

export function TrendshiftLogoIcon({ className = "size-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M2 16.5L8.2 9.5L13.4 14.8L20.5 5.5L26 11"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20.5" cy="5.5" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function RankMedal({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="10.5 3.5 29 46"
        className="h-9 w-auto shrink-0"
        role="img"
        aria-label="Trendshift number 1 medal"
      >
        <path d="M24.28 27.40 L15.64 10.60 L11.08 12.16 L19.00 29.20 Z" fill="#5a4fb0" stroke="#463a93" strokeWidth="0.4" strokeLinejoin="round" />
        <path d="M21.88 27.76 L13.60 11.44 L12.52 11.68 L20.80 28.00 Z" fill="#EFEDFB" />
        <path d="M25.72 27.40 L34.36 10.60 L38.92 12.16 L31.00 29.20 Z" fill="#5a4fb0" stroke="#463a93" strokeWidth="0.4" strokeLinejoin="round" />
        <path d="M28.12 27.76 L36.40 11.44 L37.48 11.68 L29.20 28.00 Z" fill="#EFEDFB" />
        <path d="M20.40 16.90 L22.50 12.50 L24.80 16.40 Z" fill="#EFC247" stroke="#A6781A" strokeWidth="0.6" />
        <path d="M29.60 16.90 L27.50 12.50 L25.20 16.40 Z" fill="#EFC247" stroke="#A6781A" strokeWidth="0.6" />
        <path d="M25.00 13.90 C30.40 14.20 29.90 24.40 25.00 24.50 C20.10 24.40 19.60 14.20 25.00 13.90 Z" fill="#EFC247" stroke="#A6781A" strokeWidth="0.8" />
        <ellipse cx="25.00" cy="16.25" rx="3.50" ry="2.00" fill="#FBE48E" fillOpacity="0.4" />
        <circle cx="22.90" cy="18.10" r="2.20" fill="#FFFFFF" stroke="#A6781A" strokeWidth="0.5" />
        <circle cx="27.10" cy="18.10" r="2.20" fill="#FFFFFF" stroke="#A6781A" strokeWidth="0.5" />
        <circle cx="22.90" cy="18.20" r="1.00" fill="#5A3D05" />
        <circle cx="27.10" cy="18.20" r="1.00" fill="#5A3D05" />
        <path d="M25.00 18.70 l-0.80 1.30 h1.60 Z" fill="#8A6418" />
        <defs>
          <linearGradient id="tsg-daily-1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FBE48E" />
            <stop offset="0.5" stopColor="#EFC247" />
            <stop offset="1" stopColor="#C28E26" />
          </linearGradient>
        </defs>
        <circle cx="25" cy="34" r="12" fill="url(#tsg-daily-1)" stroke="#A6781A" strokeWidth="1" />
        <ellipse cx="25" cy="29.92" rx="6.96" ry="4.08" fill="#FBE48E" fillOpacity="0.45" />
        <text x="25" y="39.25" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="15" fontWeight="800" fill="#5A3D05">1</text>
      </svg>
    );
  }
  if (rank === 2) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="10.5 3.5 29 46"
        className="h-9 w-auto shrink-0"
        role="img"
        aria-label="Trendshift number 2 medal"
      >
        <path d="M24.28 27.40 L15.64 10.60 L11.08 12.16 L19.00 29.20 Z" fill="#5a4fb0" stroke="#463a93" strokeWidth="0.4" strokeLinejoin="round" />
        <path d="M21.88 27.76 L13.60 11.44 L12.52 11.68 L20.80 28.00 Z" fill="#EFEDFB" />
        <path d="M25.72 27.40 L34.36 10.60 L38.92 12.16 L31.00 29.20 Z" fill="#5a4fb0" stroke="#463a93" strokeWidth="0.4" strokeLinejoin="round" />
        <path d="M28.12 27.76 L36.40 11.44 L37.48 11.68 L29.20 28.00 Z" fill="#EFEDFB" />
        <path d="M20.40 16.90 L22.50 12.50 L24.80 16.40 Z" fill="#CDD5E0" stroke="#6B7484" strokeWidth="0.6" />
        <path d="M29.60 16.90 L27.50 12.50 L25.20 16.40 Z" fill="#CDD5E0" stroke="#6B7484" strokeWidth="0.6" />
        <path d="M25.00 13.90 C30.40 14.20 29.90 24.40 25.00 24.50 C20.10 24.40 19.60 14.20 25.00 13.90 Z" fill="#CDD5E0" stroke="#6B7484" strokeWidth="0.8" />
        <circle cx="22.90" cy="18.10" r="2.20" fill="#FFFFFF" stroke="#6B7484" strokeWidth="0.5" />
        <circle cx="27.10" cy="18.10" r="2.20" fill="#FFFFFF" stroke="#6B7484" strokeWidth="0.5" />
        <circle cx="22.90" cy="18.20" r="1.00" fill="#333A46" />
        <circle cx="27.10" cy="18.20" r="1.00" fill="#333A46" />
        <path d="M25.00 18.70 l-0.80 1.30 h1.60 Z" fill="#5E6878" />
        <defs>
          <linearGradient id="tsg-daily-2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#EDF1F6" />
            <stop offset="0.5" stopColor="#CDD5E0" />
            <stop offset="1" stopColor="#97A1B1" />
          </linearGradient>
        </defs>
        <circle cx="25" cy="34" r="12" fill="url(#tsg-daily-2)" stroke="#6B7484" strokeWidth="1" />
        <text x="25" y="39.25" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="15" fontWeight="800" fill="#333A46">2</text>
      </svg>
    );
  }
  if (rank === 3) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="10.5 3.5 29 46"
        className="h-9 w-auto shrink-0"
        role="img"
        aria-label="Trendshift number 3 medal"
      >
        <path d="M24.28 27.40 L15.64 10.60 L11.08 12.16 L19.00 29.20 Z" fill="#5a4fb0" stroke="#463a93" strokeWidth="0.4" strokeLinejoin="round" />
        <path d="M21.88 27.76 L13.60 11.44 L12.52 11.68 L20.80 28.00 Z" fill="#EFEDFB" />
        <path d="M25.72 27.40 L34.36 10.60 L38.92 12.16 L31.00 29.20 Z" fill="#5a4fb0" stroke="#463a93" strokeWidth="0.4" strokeLinejoin="round" />
        <path d="M28.12 27.76 L36.40 11.44 L37.48 11.68 L29.20 28.00 Z" fill="#EFEDFB" />
        <path d="M20.40 16.90 L22.50 12.50 L24.80 16.40 Z" fill="#AE6736" stroke="#693C1A" strokeWidth="0.6" />
        <path d="M29.60 16.90 L27.50 12.50 L25.20 16.40 Z" fill="#AE6736" stroke="#693C1A" strokeWidth="0.6" />
        <path d="M25.00 13.90 C30.40 14.20 29.90 24.40 25.00 24.50 C20.10 24.40 19.60 14.20 25.00 13.90 Z" fill="#AE6736" stroke="#693C1A" strokeWidth="0.8" />
        <circle cx="22.90" cy="18.10" r="2.20" fill="#FFFFFF" stroke="#693C1A" strokeWidth="0.5" />
        <circle cx="27.10" cy="18.10" r="2.20" fill="#FFFFFF" stroke="#693C1A" strokeWidth="0.5" />
        <circle cx="22.90" cy="18.20" r="1.00" fill="#4A2C12" />
        <circle cx="27.10" cy="18.20" r="1.00" fill="#4A2C12" />
        <path d="M25.00 18.70 l-0.80 1.30 h1.60 Z" fill="#5C3616" />
        <defs>
          <linearGradient id="tsg-daily-3" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#D29A66" />
            <stop offset="0.5" stopColor="#AE6736" />
            <stop offset="1" stopColor="#7A481F" />
          </linearGradient>
        </defs>
        <circle cx="25" cy="34" r="12" fill="url(#tsg-daily-3)" stroke="#693C1A" strokeWidth="1" />
        <text x="25" y="39.25" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="15" fontWeight="800" fill="#FBEBDD">3</text>
      </svg>
    );
  }
  return (
    <span className="text-muted-foreground font-medium tabular-nums">
      {rank}
    </span>
  );
}

export function XPlatformIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-label="X">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function HackerNewsIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} role="img" aria-label="Hacker News">
      <rect width="24" height="24" rx="3" fill="#FF6600" />
      <path
        d="M6.951 5.896l4.112 7.708v5.064h1.583v-4.972l4.148-7.799h-1.749l-2.457 4.875c-.372.736-.766 1.557-.766 1.557s-.405-.831-.775-1.557l-2.51-4.876z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function RedditIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="#FF4500" className={className} aria-label="Reddit">
      <circle cx="12" cy="12" r="10" />
      <path
        fill="#fff"
        d="M17.5 12.2c0-.7-.6-1.3-1.3-1.3-.4 0-.7.2-1 .4-1-.7-2.3-1.1-3.8-1.2l.6-3 2.1.4a1 1 0 1 0 1-1c-.4 0-.7.2-.9.5l-2.4-.5a.3.3 0 0 0-.3.2l-.7 3.3c-1.5.1-2.8.5-3.8 1.2-.2-.2-.6-.4-1-.4-.7 0-1.3.6-1.3 1.3 0 .5.3 1 .8 1.2v.4c0 2 2.4 3.6 5.4 3.6s5.4-1.6 5.4-3.6v-.4c.4-.2.7-.7.7-1.1zM9.2 13a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8zm5.1 2.4c-.6.6-1.8.7-2.3.7s-1.7-.1-2.3-.7a.3.3 0 0 1 .4-.4c.4.4 1.3.5 1.9.5.6 0 1.5-.1 1.9-.5a.3.3 0 0 1 .4.4zm-.1-2.4a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8z"
      />
    </svg>
  );
}
