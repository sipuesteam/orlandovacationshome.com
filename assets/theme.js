/* OrlandoVacationsHome.com — pre-paint theme init (loaded synchronously
   in <head> before the stylesheet so dark-mode visitors never flash the
   light theme). app.js owns the toggle + persistence thereafter. */
(function () {
  'use strict';
  try {
    var saved = localStorage.getItem('ovh:v2:theme') ||
      localStorage.getItem('ovh-theme');
    if (saved === 'dark' || saved === 'light')
      document.documentElement.setAttribute('data-theme', saved);
    else if (window.matchMedia &&
             window.matchMedia('(prefers-color-scheme: dark)').matches)
      document.documentElement.setAttribute('data-theme', 'dark');
  } catch (e) { /* private mode / storage off: light default stands */ }
})();
