import React from 'react';

const Panel = ({ title, description, action, className = '', children }) => (
  <section className={`flex min-w-0 flex-col rounded-3xl bg-white p-5 sm:p-7 ${className}`}>
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="titre text-xl">{title}</h2>
        {description && <p className="mt-1 text-prune-500">{description}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

export default Panel;
