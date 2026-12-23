import React, { useEffect, useRef, useState } from 'react';
import { LogOut } from 'lucide-react';
import { getDisplayName, getInitials } from '../utils/userDisplay';
import { useEscapeKey } from '../utils/useEscapeKey';

const ITEM = 'flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-left hover:bg-prune-50';

// items : [{ label, Icon, onClick }], au-dessus de la déconnexion.
const AccountMenu = ({ user, onLogout, items = [] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  const close = () => setIsOpen(false);

  useEscapeKey(isOpen, close);

  useEffect(() => {
    if (!isOpen) return undefined;

    const closeOutside = (event) => {
      if (!menuRef.current?.contains(event.target)) close();
    };
    document.addEventListener('mousedown', closeOutside);
    return () => document.removeEventListener('mousedown', closeOutside);
  }, [isOpen]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="grid h-12 w-12 place-items-center rounded-full bg-prune-900 font-display text-sm font-semibold text-white hover:bg-prune-700"
        aria-label="Mon compte"
        aria-expanded={isOpen}
      >
        {getInitials(user)}
      </button>

      {isOpen && (
        <div className="arrive absolute right-0 z-50 mt-2 w-72 rounded-3xl bg-white p-2 shadow-xl shadow-prune-900/15">
          <div className="px-4 py-3">
            <p className="break-words font-semibold">{getDisplayName(user)}</p>
            <p className="break-words text-prune-500">{user?.email}</p>
          </div>
          {items.map(({ label, Icon, onClick }) => (
            <button
              key={label}
              type="button"
              className={ITEM}
              onClick={() => {
                close();
                onClick();
              }}
            >
              <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              {label}
            </button>
          ))}
          <button type="button" onClick={onLogout} className={ITEM}>
            <LogOut className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
};

export default AccountMenu;
