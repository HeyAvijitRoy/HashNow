// Counts visits with Google Analytics, on the public site only: not in local
// copies, previews or the desktop app.
// The address is sent without the part after "#", because check links hold a
// hash there. File names, text and hashes must never be passed to gtag().
(() => {
  const ID = 'G-Y4VM6347X4';
  if (location.hostname !== 'avijitroy.com') return;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', ID, {
    page_location: location.origin + location.pathname + location.search,
    allow_google_signals: false, // Visit counts only, nothing for advertising
    allow_ad_personalization_signals: false
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.append(script);
})();
