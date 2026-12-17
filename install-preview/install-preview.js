// iOS can save the install page URL rather than start_url. Always open the standard app shell when launched from the Home Screen.
if (navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches) {
  window.location.replace('/?bellin-start=1');
}
