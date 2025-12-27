import { useEffect } from 'react';

export default function DevToolsBlocker() {
  useEffect(() => {
    // Detect DevTools
    const detectDevTools = () => {
      const threshold = 160;
      if (
        window.outerWidth - window.innerWidth > threshold ||
        window.outerHeight - window.innerHeight > threshold
      ) {
        console.clear();
        document.body.innerHTML = '<h1 style="color: red; text-align: center; margin-top: 50px;">Developer tools detected. Video download is not allowed.</h1>';
      }
    };

    // Check every second
    const interval = setInterval(detectDevTools, 1000);

    return () => clearInterval(interval);
  }, []);

  return null;
}
