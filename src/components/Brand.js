import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

const Brand = ({ inverted = false }) => (
  <Link
    to="/"
    className={`inline-flex items-center gap-2 rounded-md text-lg font-bold tracking-tight ${inverted ? 'text-white' : 'text-gray-900'}`}
  >
    <span className={`grid h-8 w-8 place-items-center rounded-lg ${inverted ? 'bg-white/15' : 'bg-brand-700'}`}>
      <Leaf className="h-[18px] w-[18px] text-white" aria-hidden="true" />
    </span>
    EchoTrack
  </Link>
);

export default Brand;
