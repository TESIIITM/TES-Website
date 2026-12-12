'use client';

import { useEffect, useState } from 'react';

const KEY = 'tes-opened-applications';

function opened(): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

/**
 * Remembers in this tab that an application was opened. The server records it too;
 * this only lets a list restored by the Back button drop its "New" mark at once.
 */
export function RememberOpened({ id }: { id: string }) {
  useEffect(() => {
    const ids = opened();
    ids.add(id);
    try {
      sessionStorage.setItem(KEY, JSON.stringify([...ids].slice(-500)));
    } catch {
      // Storage blocked: the mark goes on the next fresh load instead.
    }
  }, [id]);
  return null;
}

/** "New" beside an application this person has not opened, unless it was opened in this tab since. */
export function NewMark({ id }: { id: string }) {
  const [seen, setSeen] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage only exists in the browser.
  useEffect(() => setSeen(opened().has(id)), [id]);
  if (seen) return null;
  return <span className="admin-new">New</span>;
}
