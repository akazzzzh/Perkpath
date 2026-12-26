// Start the document request while Android wakes the service worker.
self.addEventListener("activate", event => {
  if (self.registration.navigationPreload)
    event.waitUntil(self.registration.navigationPreload.enable());
});

// Keep sessions and account data network-only. Offer a retry on offline launches.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    event.preloadResponse.then(response => response || fetch(event.request)).catch(
      () =>
        new Response(
          `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Perkpath</title><body style="background:#180e12;color:white;text-align:center;font:18px system-ui;padding:20vh 1rem">
    <h1>Perkpath</h1><p>Reconnect to the internet to open Perkpath.</p>
    <button style="background:#ad2048;color:white;border:0;border-radius:12px;padding:14px 28px;font:inherit" onclick="location.reload()">Try again</button>`,
          { headers: { "Content-Type": "text/html; charset=utf-8" } },
        ),
    ),
  );
});
