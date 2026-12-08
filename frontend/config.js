// Backend API URL: uses localhost:8000 when frontend runs separately (e.g. :5500),
// or same-origin when served directly by FastAPI (locally on :8000 or deployed).
// If deploying frontend separately (e.g. Vercel), replace window.location.origin with your backend URL.
(function () {
  var h = window.location.hostname;
  var p = window.location.port;
  window.ELEVATEX_API =
    (h === 'localhost' || h === '127.0.0.1') && p !== '8000'
      ? 'http://localhost:8000'
      : window.location.origin;
})();
