/* QuestNest service worker: shows phone notifications sent by the family's devices. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {} } catch (x) { d = { title: 'QuestNest', body: e.data ? e.data.text() : '' } }
  e.waitUntil(self.registration.showNotification(d.title || 'QuestNest', {
    body: d.body || '', tag: d.tag || 'qn', renotify: true, icon: '/icon512.png', badge: '/icon180.png', data: { url: d.url || '/' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { try { c.postMessage({ qn: 'open-requests' }) } catch (x) { } return c.focus() } }
    return self.clients.openWindow(url);
  })());
});
