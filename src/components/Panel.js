import React from 'react';

const Panel = ({ title, description, action, className = '', children }) => (
  <section className={`flex flex-col rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 ${className}`}>
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-gray-500">{description}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

export default Panel;
