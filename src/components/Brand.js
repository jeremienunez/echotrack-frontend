import React from 'react';
import { Link } from 'react-router-dom';

// La marque : une route en 2,5D et la trace qui s'y pose.
export const BrandMark = ({ className = 'h-8 w-8' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="#2a1628" />
    <path d="M4 20.5 20 11.3l8 4.6-16 9.2z" fill="#6f5069" />
    <path d="M7.5 15.2 18.6 8.8v6.4L7.5 21.6z" fill="#ff4a2b" />
    <path d="m7.5 15.2-2.2-1.3 11.1-6.4 2.2 1.3z" fill="#ff8a73" />
    <path d="m5.3 13.9 2.2 1.3v6.4l-2.2-1.3z" fill="#b92a10" />
    <circle cx="22.8" cy="13.6" r="2.7" fill="#f7dc4a" />
  </svg>
);

const Brand = ({ inverted = false }) => (
  <Link
    to="/"
    className={`inline-flex items-center gap-2.5 rounded-md font-display text-lg font-extrabold tracking-tight [font-stretch:115%] ${
      inverted ? 'text-white' : 'text-prune-900'
    }`}
  >
    <BrandMark className={`h-8 w-8 rounded-lg ${inverted ? 'ring-1 ring-white/25' : ''}`} />
    EchoTrack
  </Link>
);

export default Brand;
