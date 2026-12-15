/**
 * Inline boot script for app/layout.tsx (server-safe module, no 'use client').
 * Runs before first paint: marks JS as available (so scroll reveals may hide
 * content; without JS everything stays visible), applies the stored motion
 * preference, and pauses all CSS loops while the tab is hidden.
 * Must stay in sync with the storage key in src/lib/motion.ts.
 */
export const BOOT_SCRIPT = `(function(){var d=document.documentElement;d.classList.add('js');try{if(localStorage.getItem('foton.motion')==='off')d.dataset.motion='off'}catch(e){}document.addEventListener('visibilitychange',function(){if(document.hidden)d.setAttribute('data-hidden','');else d.removeAttribute('data-hidden')})})();`;
