import React from 'react';
import { Link } from 'react-router-dom';
import { MARK_PATH, MARK_WIDTH } from './brandMark';

export const BrandMark = ({ className = 'h-8 w-8' }) => (
  <svg viewBox="0 0 104 100" className={`text-trace-500 ${className}`} aria-hidden="true">
    <path d={MARK_PATH} fill="none" stroke="currentColor" strokeWidth={MARK_WIDTH} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// La couleur du nom suit celle du texte autour.
const Brand = () => (
  <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-md font-display text-xl font-semibold tracking-[-0.045em]">
    <BrandMark />
    EchoTrack
  </Link>
);

export default Brand;
