import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut } from 'lucide-react';
import { getDisplayName, getInitials } from '../utils/userDisplay';
import { useEscapeKey } from '../utils/useEscapeKey';

const AccountMenu = ({ user, onLogout }) => {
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
        className="flex items-center gap-2 rounded-full p-1 pr-2 hover:bg-prune-100"
        aria-label="Mon compte"
        aria-expanded={isOpen}
      >
        <span className="grid h-9 w-9 place-items-center rounded-full bg-citron-400 text-xs font-bold text-prune-900">
          {getInitials(user)}
        </span>
        <ChevronDown className="h-4 w-4 text-prune-500" aria-hidden="true" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 rounded-xl border border-prune-200 bg-white shadow-lg">
          <div className="border-b border-prune-100 px-4 py-3">
            <p className="break-words text-sm font-semibold">{getDisplayName(user)}</p>
            <p className="break-words text-sm text-prune-500">{user?.email}</p>
          </div>
          <div className="p-1">
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center gap-2 min-h-11 rounded-lg px-3 py-2 text-sm font-medium text-trace-700 hover:bg-trace-100"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Se déconnecter
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountMenu;
