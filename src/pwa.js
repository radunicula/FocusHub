export function registerServiceWorker() {
  // Skip file:// and chrome-extension:// contexts where service workers are unsupported or unneeded.
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .catch((err) => console.warn('Service worker registration failed:', err));
  });
}
