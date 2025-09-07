// VTON AI Service Worker
// Version: 1.0.0

const CACHE_NAME = 'vton-ai-v1.0.0';
const STATIC_CACHE = `${CACHE_NAME}-static`;
const DYNAMIC_CACHE = `${CACHE_NAME}-dynamic`;
const API_CACHE = `${CACHE_NAME}-api`;
const IMAGE_CACHE = `${CACHE_NAME}-images`;

// Cache expiration times (in milliseconds)
const CACHE_EXPIRY = {
  static: 7 * 24 * 60 * 60 * 1000, // 7 days
  dynamic: 24 * 60 * 60 * 1000, // 24 hours
  api: 5 * 60 * 1000, // 5 minutes
  images: 3 * 24 * 60 * 60 * 1000, // 3 days
};

// Resources to cache immediately
const STATIC_ASSETS = [
  '/',
  '/tryon',
  '/gallery',
  '/offline',
  '/manifest.json',
  '/_next/static/css/app.css',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/fonts/GeistVF.woff',
  '/fonts/GeistMonoVF.woff',
];

// API endpoints that should be cached
const CACHEABLE_APIS = [
  '/api/stats',
  '/api/health',
  '/api/queue/stats',
];

// Background sync tags
const SYNC_TAGS = {
  uploadRetry: 'upload-retry',
  tryonQueue: 'tryon-queue',
  analytics: 'analytics-sync',
};

// IndexedDB for background sync queue
let syncDB;

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');
  
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(STATIC_CACHE);
        await cache.addAll(STATIC_ASSETS);
        console.log('[SW] Static assets cached successfully');
        
        // Initialize IndexedDB for sync queue
        await initSyncDB();
        
        // Skip waiting to activate immediately
        self.skipWaiting();
      } catch (error) {
        console.error('[SW] Failed to cache static assets:', error);
      }
    })()
  );
});

// Activate event - cleanup old caches and claim clients
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');
  
  event.waitUntil(
    (async () => {
      try {
        // Clean up old caches
        const cacheNames = await caches.keys();
        const deletePromises = cacheNames
          .filter(cacheName => 
            cacheName.startsWith('vton-ai-') && 
            !cacheName.startsWith(CACHE_NAME)
          )
          .map(cacheName => {
            console.log('[SW] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          });
        
        await Promise.all(deletePromises);
        
        // Claim all clients
        await clients.claim();
        console.log('[SW] Service worker activated and clients claimed');
      } catch (error) {
        console.error('[SW] Activation failed:', error);
      }
    })()
  );
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip non-GET requests and chrome-extension requests
  if (request.method !== 'GET' || url.protocol === 'chrome-extension:') {
    return;
  }
  
  // Route requests to appropriate cache strategies
  if (isStaticAsset(url)) {
    event.respondWith(handleStaticAssets(request));
  } else if (isApiRequest(url)) {
    event.respondWith(handleApiRequest(request));
  } else if (isImageRequest(url)) {
    event.respondWith(handleImageRequest(request));
  } else if (isNavigationRequest(request)) {
    event.respondWith(handleNavigationRequest(request));
  } else {
    event.respondWith(handleDynamicRequest(request));
  }
});

// Background sync for retry mechanisms
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync triggered:', event.tag);
  
  switch (event.tag) {
    case SYNC_TAGS.uploadRetry:
      event.waitUntil(retryFailedUploads());
      break;
    case SYNC_TAGS.tryonQueue:
      event.waitUntil(processTryOnQueue());
      break;
    case SYNC_TAGS.analytics:
      event.waitUntil(syncAnalytics());
      break;
    default:
      console.log('[SW] Unknown sync tag:', event.tag);
  }
});

// Push notifications
self.addEventListener('push', (event) => {
  console.log('[SW] Push notification received');
  
  if (!event.data) return;
  
  try {
    const data = event.data.json();
    const options = {
      body: data.body,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-96x96.png',
      data: data.data,
      actions: data.actions || [],
      requireInteraction: data.requireInteraction || false,
      silent: data.silent || false,
    };
    
    event.waitUntil(
      self.registration.showNotification(data.title || 'VTON AI', options)
    );
  } catch (error) {
    console.error('[SW] Failed to process push notification:', error);
  }
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked:', event.notification.data);
  
  event.notification.close();
  
  // Handle notification actions
  const action = event.action;
  const data = event.notification.data || {};
  
  event.waitUntil(
    (async () => {
      try {
        const clientList = await clients.matchAll({ type: 'window' });
        
        // Try to focus existing client
        for (const client of clientList) {
          if (client.url === data.url && 'focus' in client) {
            await client.focus();
            return;
          }
        }
        
        // Open new window if no existing client
        if (data.url && clients.openWindow) {
          await clients.openWindow(data.url);
        }
      } catch (error) {
        console.error('[SW] Failed to handle notification click:', error);
      }
    })()
  );
});

// Message handling for client communication
self.addEventListener('message', (event) => {
  const { type, data } = event.data;
  
  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting();
      break;
    case 'GET_VERSION':
      event.ports[0].postMessage({ version: CACHE_NAME });
      break;
    case 'QUEUE_UPLOAD':
      queueFailedUpload(data);
      break;
    case 'QUEUE_TRYON':
      queueTryOnJob(data);
      break;
    case 'CLEAR_CACHE':
      clearSpecificCache(data.cacheType);
      break;
    default:
      console.log('[SW] Unknown message type:', type);
  }
});

// Cache Strategy Implementations

// Static assets: Cache-first with fallback
async function handleStaticAssets(request) {
  try {
    const cache = await caches.open(STATIC_CACHE);
    const cached = await cache.match(request);
    
    if (cached) {
      // Check if cache is still valid
      const cacheTime = await getCacheTime(STATIC_CACHE, request.url);
      if (cacheTime && (Date.now() - cacheTime < CACHE_EXPIRY.static)) {
        return cached;
      }
    }
    
    // Fetch fresh version
    const fresh = await fetch(request);
    if (fresh.ok) {
      await cache.put(request, fresh.clone());
      await setCacheTime(STATIC_CACHE, request.url, Date.now());
    }
    
    return fresh;
  } catch (error) {
    console.error('[SW] Static asset fetch failed:', error);
    // Return cached version as fallback
    const cache = await caches.open(STATIC_CACHE);
    return cache.match(request) || new Response('Asset not available offline', { status: 503 });
  }
}

// API requests: Network-first with cache fallback
async function handleApiRequest(request) {
  try {
    const fresh = await fetch(request.clone());
    
    if (fresh.ok && CACHEABLE_APIS.some(api => request.url.includes(api))) {
      const cache = await caches.open(API_CACHE);
      await cache.put(request, fresh.clone());
      await setCacheTime(API_CACHE, request.url, Date.now());
    }
    
    return fresh;
  } catch (error) {
    console.error('[SW] API request failed:', error);
    
    // Try to serve from cache
    const cache = await caches.open(API_CACHE);
    const cached = await cache.match(request);
    
    if (cached) {
      // Add offline header
      const response = cached.clone();
      response.headers.set('X-Served-From', 'cache');
      return response;
    }
    
    // Return offline response
    return new Response(JSON.stringify({
      error: 'Offline',
      message: 'This feature is not available offline'
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// Image requests: Cache-first with network fallback
async function handleImageRequest(request) {
  try {
    const cache = await caches.open(IMAGE_CACHE);
    const cached = await cache.match(request);
    
    if (cached) {
      const cacheTime = await getCacheTime(IMAGE_CACHE, request.url);
      if (cacheTime && (Date.now() - cacheTime < CACHE_EXPIRY.images)) {
        return cached;
      }
    }
    
    const fresh = await fetch(request);
    if (fresh.ok) {
      await cache.put(request, fresh.clone());
      await setCacheTime(IMAGE_CACHE, request.url, Date.now());
    }
    
    return fresh;
  } catch (error) {
    console.error('[SW] Image fetch failed:', error);
    
    const cache = await caches.open(IMAGE_CACHE);
    const cached = await cache.match(request);
    
    if (cached) {
      return cached;
    }
    
    // Return placeholder image
    return new Response('', { status: 404 });
  }
}

// Navigation requests: Network-first with offline fallback
async function handleNavigationRequest(request) {
  try {
    const fresh = await fetch(request);
    
    if (fresh.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      await cache.put(request, fresh.clone());
    }
    
    return fresh;
  } catch (error) {
    console.error('[SW] Navigation request failed:', error);
    
    // Try cached version first
    const cache = await caches.open(DYNAMIC_CACHE);
    const cached = await cache.match(request);
    
    if (cached) {
      return cached;
    }
    
    // Serve offline page
    return caches.match('/offline') || new Response('Offline', { status: 503 });
  }
}

// Dynamic requests: Network-first
async function handleDynamicRequest(request) {
  try {
    const fresh = await fetch(request);
    
    if (fresh.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      await cache.put(request, fresh.clone());
      await setCacheTime(DYNAMIC_CACHE, request.url, Date.now());
    }
    
    return fresh;
  } catch (error) {
    console.error('[SW] Dynamic request failed:', error);
    
    const cache = await caches.open(DYNAMIC_CACHE);
    const cached = await cache.match(request);
    
    if (cached) {
      const cacheTime = await getCacheTime(DYNAMIC_CACHE, request.url);
      if (cacheTime && (Date.now() - cacheTime < CACHE_EXPIRY.dynamic)) {
        return cached;
      }
    }
    
    return new Response('Content not available offline', { status: 503 });
  }
}

// Helper Functions

function isStaticAsset(url) {
  return url.pathname.includes('/_next/static/') ||
         url.pathname.includes('/fonts/') ||
         url.pathname.includes('/icons/') ||
         url.pathname.endsWith('.css') ||
         url.pathname.endsWith('.js') ||
         url.pathname === '/manifest.json';
}

function isApiRequest(url) {
  return url.pathname.startsWith('/api/');
}

function isImageRequest(url) {
  return /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(url.pathname) ||
         url.pathname.includes('/images/');
}

function isNavigationRequest(request) {
  return request.mode === 'navigate';
}

// IndexedDB utilities for sync queue
async function initSyncDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('VTONSyncDB', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      syncDB = request.result;
      resolve(syncDB);
    };
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      
      // Create object stores
      if (!db.objectStoreNames.contains('uploads')) {
        const uploadStore = db.createObjectStore('uploads', { keyPath: 'id' });
        uploadStore.createIndex('timestamp', 'timestamp');
      }
      
      if (!db.objectStoreNames.contains('tryons')) {
        const tryonStore = db.createObjectStore('tryons', { keyPath: 'id' });
        tryonStore.createIndex('timestamp', 'timestamp');
      }
      
      if (!db.objectStoreNames.contains('analytics')) {
        const analyticsStore = db.createObjectStore('analytics', { keyPath: 'id' });
        analyticsStore.createIndex('timestamp', 'timestamp');
      }
    };
  });
}

// Cache time tracking
async function setCacheTime(cacheName, url, timestamp) {
  try {
    const cache = await caches.open(`${cacheName}-meta`);
    await cache.put(url, new Response(timestamp.toString()));
  } catch (error) {
    console.error('[SW] Failed to set cache time:', error);
  }
}

async function getCacheTime(cacheName, url) {
  try {
    const cache = await caches.open(`${cacheName}-meta`);
    const response = await cache.match(url);
    if (response) {
      const timestamp = await response.text();
      return parseInt(timestamp, 10);
    }
  } catch (error) {
    console.error('[SW] Failed to get cache time:', error);
  }
  return null;
}

// Background sync handlers
async function retryFailedUploads() {
  console.log('[SW] Retrying failed uploads...');
  
  if (!syncDB) return;
  
  try {
    const transaction = syncDB.transaction(['uploads'], 'readwrite');
    const store = transaction.objectStore('uploads');
    const uploads = await getAllFromStore(store);
    
    for (const upload of uploads) {
      try {
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: upload.formData,
        });
        
        if (response.ok) {
          // Remove from sync queue
          await deleteFromStore(store, upload.id);
          console.log('[SW] Upload retry successful:', upload.id);
        }
      } catch (error) {
        console.error('[SW] Upload retry failed:', error);
      }
    }
  } catch (error) {
    console.error('[SW] Failed to process upload queue:', error);
  }
}

async function processTryOnQueue() {
  console.log('[SW] Processing try-on queue...');
  
  if (!syncDB) return;
  
  try {
    const transaction = syncDB.transaction(['tryons'], 'readwrite');
    const store = transaction.objectStore('tryons');
    const tryons = await getAllFromStore(store);
    
    for (const tryon of tryons) {
      try {
        const response = await fetch('/api/vton', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tryon.data),
        });
        
        if (response.ok) {
          await deleteFromStore(store, tryon.id);
          console.log('[SW] Try-on retry successful:', tryon.id);
        }
      } catch (error) {
        console.error('[SW] Try-on retry failed:', error);
      }
    }
  } catch (error) {
    console.error('[SW] Failed to process try-on queue:', error);
  }
}

async function syncAnalytics() {
  console.log('[SW] Syncing analytics...');
  // Implementation for analytics sync
}

// Queue management
async function queueFailedUpload(uploadData) {
  if (!syncDB) return;
  
  const transaction = syncDB.transaction(['uploads'], 'readwrite');
  const store = transaction.objectStore('uploads');
  
  await addToStore(store, {
    id: `upload-${Date.now()}`,
    timestamp: Date.now(),
    formData: uploadData,
  });
  
  // Register background sync
  await self.registration.sync.register(SYNC_TAGS.uploadRetry);
}

async function queueTryOnJob(jobData) {
  if (!syncDB) return;
  
  const transaction = syncDB.transaction(['tryons'], 'readwrite');
  const store = transaction.objectStore('tryons');
  
  await addToStore(store, {
    id: `tryon-${Date.now()}`,
    timestamp: Date.now(),
    data: jobData,
  });
  
  await self.registration.sync.register(SYNC_TAGS.tryonQueue);
}

// IndexedDB helpers
function getAllFromStore(store) {
  return new Promise((resolve, reject) => {
    const request = store.getAll();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function addToStore(store, data) {
  return new Promise((resolve, reject) => {
    const request = store.add(data);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function deleteFromStore(store, id) {
  return new Promise((resolve, reject) => {
    const request = store.delete(id);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

// Cache management
async function clearSpecificCache(cacheType) {
  const cacheNames = {
    static: STATIC_CACHE,
    dynamic: DYNAMIC_CACHE,
    api: API_CACHE,
    images: IMAGE_CACHE,
  };
  
  const cacheName = cacheNames[cacheType];
  if (cacheName) {
    await caches.delete(cacheName);
    await caches.delete(`${cacheName}-meta`);
    console.log('[SW] Cache cleared:', cacheName);
  }
}

console.log('[SW] Service worker script loaded');