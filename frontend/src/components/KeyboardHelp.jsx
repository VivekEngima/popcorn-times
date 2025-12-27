import React, { useState } from 'react';
import { Keyboard, X } from 'lucide-react';

export default function KeyboardHelp() {
  const [isOpen, setIsOpen] = useState(false);

  const shortcuts = [
    { key: 'Space', action: 'Play/Pause' },
    { key: '←', action: 'Rewind 10s' },
    { key: '→', action: 'Forward 10s' },
    { key: 'F', action: 'Fullscreen' },
    { key: 'M', action: 'Mute/Unmute' },
  ];

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 w-12 h-12 rounded-full bg-netflix-red flex items-center justify-center hover:bg-red-700 transition shadow-lg z-40"
      >
        <Keyboard className="w-6 h-6 text-white" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-netflix-darkgray rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Keyboard Shortcuts</h3>
              <button onClick={() => setIsOpen(false)} className="hover:text-netflix-red">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-3">
              {shortcuts.map((shortcut) => (
                <div key={shortcut.key} className="flex items-center justify-between">
                  <span className="text-gray-400">{shortcut.action}</span>
                  <kbd className="px-3 py-1 bg-netflix-gray rounded text-sm font-mono">
                    {shortcut.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
