const CACHE_NAME = 'image-classifier-v1';

const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/style.css',
    '/app.js',
    '/manifest.json'
];

const EXTERNAL_ASSETS = [
    'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.17.0/dist/tf.min.js',
    'https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js'
];

const MODEL_ASSETS = [
    'https://tfhub.dev/google/tfjs-model/imagenet/mobilenet_v2_100_224/classification/3/default/1/model.json'
];

async function cacheExternalAssets() {
    const cache = await caches.open(CACHE_NAME);
    
    for (const url of EXTERNAL_ASSETS) {
        try {
            const response = await fetch(url);
            if (response.ok) {
                await cache.put(url, response);
                console.log('Cached:', url);
            }
        } catch (error) {
            console.warn('Impossibile cachare:', url, error);
        }
    }
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE_NAME);
            
            await cache.addAll(STATIC_ASSETS);
            
            await cacheExternalAssets();
            
            await self.skipWaiting();
            
            console.log('Service Worker installato e cache pronta');
        })()
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            const cacheNames = await caches.keys();
            
            await Promise.all(
                cacheNames
                    .filter(name => name !== CACHE_NAME)
                    .map(name => caches.delete(name))
            );
            
            await self.clients.claim();
            
            console.log('Service Worker attivato');
        })()
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    
    if (request.method !== 'GET') {
        return;
    }
    
    if (url.origin === location.origin) {
        event.respondWith(cacheFirst(request));
        return;
    }
    
    if (isExternalAsset(request.url)) {
        event.respondWith(cacheFirst(request));
        return;
    }
    
    event.respondWith(networkFirst(request));
});

function isExternalAsset(url) {
    return url.includes('cdn.jsdelivr.net') || 
           url.includes('tfhub.dev') ||
           url.includes('storage.googleapis.com');
}

async function cacheFirst(request) {
    const cache = await caches.open(CACHE_NAME);
    
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
        return cachedResponse;
    }
    
    try {
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            const responseClone = networkResponse.clone();
            cache.put(request, responseClone);
        }
        
        return networkResponse;
    } catch (error) {
        console.error('Errore fetch:', request.url, error);
        
        return new Response('Offline - Risorsa non disponibile', {
            status: 503,
            statusText: 'Service Unavailable'
        });
    }
}

async function networkFirst(request) {
    try {
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
    } catch (error) {
        const cache = await caches.open(CACHE_NAME);
        const cachedResponse = await cache.match(request);
        
        if (cachedResponse) {
            return cachedResponse;
        }
        
        return new Response('Offline', {
            status: 503,
            statusText: 'Service Unavailable'
        });
    }
}
