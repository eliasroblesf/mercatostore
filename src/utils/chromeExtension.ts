/**
 * Generates a ready-to-load Chrome Extension (Manifest V3) ZIP archive
 * directly in the browser with zero external libraries.
 *
 * The extension bridges Mercato with facebook.com/marketplace/create/item
 * to autofill Title, Price, Description, Location, and attempt Photo injection
 * without manual copy & paste.
 */

interface ZipEntry {
  name: string;
  content: Uint8Array;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createZipBlob(files: Record<string, string>): Blob {
  const encoder = new TextEncoder();
  const entries: ZipEntry[] = Object.entries(files).map(([name, text]) => ({
    name,
    content: encoder.encode(text),
  }));

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.content;
    const checksum = crc32(data);
    const size = data.length;

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed to extract
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // Compression method: 0 (STORE)
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0, true); // Mod date
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory file header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central dir signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // Compression: STORE
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + size;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // End of central directory signature
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts.map((u) => u.buffer as ArrayBuffer),
    ...centralParts.map((u) => u.buffer as ArrayBuffer),
    eocd.buffer as ArrayBuffer,
  ];

  return new Blob(blobParts, { type: 'application/zip' });
}

export const EXTENSION_VERSION = '1.0.0';

function buildExtensionFiles(): Record<string, string> {
  const manifestJson = JSON.stringify(
    {
      manifest_version: 3,
      name: 'Mercato → Facebook Marketplace Autofill',
      version: EXTENSION_VERSION,
      description:
        'Automatically fills Facebook Marketplace item listings directly from your personal Mercato store without copy & paste.',
      permissions: ['storage', 'tabs'],
      host_permissions: [
        'https://www.facebook.com/*',
        'https://web.facebook.com/*',
        'https://m.facebook.com/*',
      ],
      background: {
        service_worker: 'background.js',
      },
      action: {
        default_popup: 'popup.html',
        default_title: 'Mercato Marketplace Autofill',
      },
      content_scripts: [
        {
          matches: ['http://localhost/*', 'http://127.0.0.1/*', 'https://*/*'],
          exclude_matches: [
            'https://www.facebook.com/*',
            'https://web.facebook.com/*',
            'https://m.facebook.com/*',
          ],
          js: ['mercato-bridge.js'],
          run_at: 'document_start',
        },
        {
          matches: [
            'https://www.facebook.com/marketplace/*',
            'https://web.facebook.com/marketplace/*',
          ],
          js: ['fb-autofill.js'],
          run_at: 'document_idle',
        },
      ],
    },
    null,
    2
  );

  const backgroundJs = `// Mercato -> Facebook Marketplace Autofill Service Worker
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || !message.type) return;

  if (message.type === 'MERCATO_SAVE_AND_OPEN') {
    const record = {
      ...message.payload,
      queuedAt: Date.now(),
    };
    chrome.storage.local.set({ mercatoPendingListing: record }, () => {
      chrome.tabs.create(
        { url: 'https://www.facebook.com/marketplace/create/item', active: true },
        () => {
          sendResponse({ ok: true });
        }
      );
    });
    return true;
  }

  if (message.type === 'MERCATO_GET_PENDING') {
    chrome.storage.local.get(['mercatoPendingListing'], (res) => {
      const item = res.mercatoPendingListing || null;
      // Expire queued drafts after 20 minutes to avoid stale autofills
      if (item && Date.now() - item.queuedAt > 20 * 60 * 1000) {
        chrome.storage.local.remove(['mercatoPendingListing'], () => sendResponse({ item: null }));
        return;
      }
      sendResponse({ item });
    });
    return true;
  }

  if (message.type === 'MERCATO_CLEAR_PENDING') {
    chrome.storage.local.remove(['mercatoPendingListing'], () => {
      sendResponse({ ok: true });
    });
    return true;
  }
});
`;

  const mercatoBridgeJs = `// Runs on Mercato pages to announce extension presence and forward listings to background.js
(function () {
  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    const { source, type, payload } = event.data;
    if (source !== 'MERCATO_WEBAPP') return;

    if (type === 'MERCATO_PING') {
      window.postMessage(
        { source: 'MERCATO_EXT', type: 'MERCATO_PONG', version: '${EXTENSION_VERSION}' },
        '*'
      );
      return;
    }

    if (type === 'MERCATO_QUEUE_LISTING' && payload) {
      chrome.runtime.sendMessage(
        { type: 'MERCATO_SAVE_AND_OPEN', payload },
        (response) => {
          window.postMessage(
            {
              source: 'MERCATO_EXT',
              type: 'MERCATO_QUEUED',
              ok: Boolean(response && response.ok),
            },
            '*'
          );
        }
      );
    }
  });

  // Proactively announce availability once DOM is ready
  const announce = () => {
    window.postMessage(
      { source: 'MERCATO_EXT', type: 'MERCATO_PONG', version: '${EXTENSION_VERSION}' },
      '*'
    );
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', announce, { once: true });
  } else {
    announce();
  }
})();
`;

  const fbAutofillJs = `// Autofills Facebook Marketplace "Create Item" form from Mercato without copy & paste
(function () {
  let activeListing = null;
  let hasRunOnce = false;
  let lastUrl = location.href;

  function setNativeValue(element, value) {
    if (!element) return false;
    element.focus();

    if (element.isContentEditable) {
      element.textContent = value;
      element.dispatchEvent(new InputEvent('input', { bubbles: true, data: value }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }

    const proto =
      element.tagName === 'TEXTAREA'
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    if (descriptor && descriptor.set) {
      descriptor.set.call(element, value);
    } else {
      element.value = value;
    }

    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  function normalize(str) {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\\u0300-\\u036f]/g, '')
      .trim();
  }

  function getFieldLabelText(el) {
    const parts = [];
    const aria = el.getAttribute('aria-label');
    if (aria) parts.push(aria);
    const placeholder = el.getAttribute('placeholder');
    if (placeholder) parts.push(placeholder);

    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
      labelledBy.split(/\\s+/).forEach((id) => {
        const ref = document.getElementById(id);
        if (ref && ref.textContent) parts.push(ref.textContent);
      });
    }

    const labelAncestor = el.closest('label');
    if (labelAncestor && labelAncestor.textContent) {
      parts.push(labelAncestor.textContent);
    }

    if (el.parentElement && el.parentElement.textContent) {
      parts.push(el.parentElement.textContent.slice(0, 80));
    }

    return normalize(parts.join(' '));
  }

  function findInputByKeywords(keywords, preferTextarea) {
    const selector = preferTextarea
      ? 'textarea, div[contenteditable="true"], input[type="text"]'
      : 'input[type="text"], input:not([type]), input[type="number"], textarea';
    const candidates = Array.from(document.querySelectorAll(selector)).filter((el) => {
      if (el.offsetParent === null) return false;
      if (el.getAttribute('aria-hidden') === 'true') return false;
      return true;
    });

    for (const el of candidates) {
      const text = getFieldLabelText(el);
      if (keywords.some((kw) => text.includes(kw))) {
        return el;
      }
    }
    return null;
  }

  async function tryAttachPhotos(imageUrls) {
    if (!Array.isArray(imageUrls) || imageUrls.length === 0) return 0;
    const fileInput = document.querySelector('input[type="file"][accept*="image"]');
    if (!fileInput) return 0;

    try {
      const dt = new DataTransfer();
      let attached = 0;
      for (let i = 0; i < Math.min(imageUrls.length, 6); i++) {
        const src = imageUrls[i];
        if (!src || !src.startsWith('data:image/')) continue;
        const res = await fetch(src);
        const blob = await res.blob();
        const file = new File([blob], 'mercato-photo-' + (i + 1) + '.jpg', {
          type: blob.type || 'image/jpeg',
        });
        dt.items.add(file);
        attached++;
      }
      if (attached > 0) {
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
        fileInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return attached;
    } catch {
      return 0;
    }
  }

  async function runAutofill(listing) {
    const status = {
      title: false,
      price: false,
      description: false,
      location: false,
      photos: 0,
    };

    const titleEl = findInputByKeywords(['title', 'titulo'], false);
    if (titleEl && listing.title) {
      status.title = setNativeValue(titleEl, listing.title);
    }

    const priceEl = findInputByKeywords(['price', 'precio'], false);
    if (priceEl && listing.price) {
      status.price = setNativeValue(priceEl, String(listing.price));
    }

    const descEl = findInputByKeywords(['description', 'descripcion'], true);
    if (descEl && listing.description) {
      status.description = setNativeValue(descEl, listing.description);
    }

    const locEl = findInputByKeywords(['location', 'ubicacion'], false);
    if (locEl && listing.location) {
      status.location = setNativeValue(locEl, listing.location);
    }

    if (Array.isArray(listing.images) && listing.images.length > 0) {
      status.photos = await tryAttachPhotos(listing.images);
    }

    renderHelperWidget(listing, status);
    return status;
  }

  function renderHelperWidget(listing, status) {
    const existing = document.getElementById('mercato-autofill-hud');
    if (existing) existing.remove();

    const box = document.createElement('div');
    box.id = 'mercato-autofill-hud';
    box.style.cssText = [
      'position:fixed',
      'bottom:20px',
      'right:20px',
      'z-index:2147483647',
      'width:320px',
      'background:#ffffff',
      'color:#111111',
      'border:1px solid #d4d4d8',
      'border-radius:14px',
      'box-shadow:0 16px 40px rgba(0,0,0,0.18)',
      'font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif',
      'font-size:13px',
      'padding:16px',
      'line-height:1.45',
    ].join(';');

    const check = (ok, label) =>
      '<span style="color:' + (ok ? '#15803d' : '#71717a') + ';font-weight:600">' +
      (ok ? '✓ ' : '• ') +
      label +
      '</span>';

    box.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">' +
      '<strong style="font-size:14px;">Mercato Autofill</strong>' +
      '<button id="mercato-hud-close" style="border:none;background:transparent;cursor:pointer;color:#71717a;font-size:16px;line-height:1;">×</button>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;font-size:12px;margin-bottom:10px;">' +
      check(status.title, 'Título') +
      check(status.price, 'Precio') +
      check(status.description, 'Descripción') +
      check(status.location, 'Ubicación') +
      (status.photos > 0 ? check(true, status.photos + ' foto(s)') : '') +
      '</div>' +
      '<div style="font-size:12px;color:#52525b;background:#fafafa;border:1px solid #e4e4e7;border-radius:8px;padding:8px 10px;margin-bottom:10px;">' +
      '<div><strong>Categoría:</strong> ' + (listing.fbCategory || '-') + '</div>' +
      '<div><strong>Condición:</strong> ' + (listing.fbCondition || '-') + '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;">' +
      '<button id="mercato-hud-rerun" style="flex:1;padding:8px 10px;border:none;border-radius:8px;background:#1d4ed8;color:#ffffff;font-weight:600;font-size:12px;cursor:pointer;">Re-llenar</button>' +
      '<button id="mercato-hud-clear" style="padding:8px 10px;border:1px solid #d4d4d8;border-radius:8px;background:#ffffff;color:#111111;font-weight:500;font-size:12px;cursor:pointer;">Listo</button>' +
      '</div>';

    document.body.appendChild(box);

    document.getElementById('mercato-hud-rerun')?.addEventListener('click', () => {
      void runAutofill(listing);
    });

    const clearAndClose = () => {
      chrome.runtime.sendMessage({ type: 'MERCATO_CLEAR_PENDING' });
      box.remove();
    };
    document.getElementById('mercato-hud-close')?.addEventListener('click', clearAndClose);
    document.getElementById('mercato-hud-clear')?.addEventListener('click', clearAndClose);
  }

  function attemptStart() {
    if (!location.pathname.includes('/marketplace/create/item')) return;
    chrome.runtime.sendMessage({ type: 'MERCATO_GET_PENDING' }, (res) => {
      const listing = res && res.item;
      if (!listing) return;
      activeListing = listing;

      let tries = 0;
      const timer = setInterval(() => {
        tries++;
        const titleEl = findInputByKeywords(['title', 'titulo'], false);
        const priceEl = findInputByKeywords(['price', 'precio'], false);
        if ((titleEl && priceEl) || tries >= 25) {
          clearInterval(timer);
          if (!hasRunOnce) {
            hasRunOnce = true;
            void runAutofill(activeListing);
          }
        }
      }, 450);
    });
  }

  // Watch SPA route transitions on Facebook
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      hasRunOnce = false;
      attemptStart();
    }
  }, 800);

  attemptStart();
})();
`;

  const popupHtml = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>Mercato Autofill</title>
    <style>
      body {
        width: 280px;
        margin: 0;
        padding: 16px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #111111;
        background: #ffffff;
      }
      h1 {
        font-size: 15px;
        margin: 0 0 6px;
      }
      p {
        font-size: 12px;
        color: #52525b;
        margin: 0 0 12px;
        line-height: 1.45;
      }
      .card {
        border: 1px solid #e4e4e7;
        border-radius: 8px;
        padding: 10px;
        background: #fafafa;
        font-size: 12px;
        margin-bottom: 12px;
      }
      button {
        width: 100%;
        padding: 8px 12px;
        border: none;
        border-radius: 8px;
        background: #111111;
        color: #ffffff;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      button.secondary {
        margin-top: 8px;
        background: #ffffff;
        color: #111111;
        border: 1px solid #d4d4d8;
      }
    </style>
  </head>
  <body>
    <h1>Mercato → Marketplace</h1>
    <p>Extensión privada lista para autollenar tus anuncios desde Mercato.</p>
    <div id="status" class="card">Sin anuncio en cola.</div>
    <button id="open-fb" type="button">Abrir Facebook Marketplace</button>
    <button id="clear-btn" class="secondary" type="button">Limpiar cola</button>
    <script src="popup.js"></script>
  </body>
</html>
`;

  const popupJs = `chrome.runtime.sendMessage({ type: 'MERCATO_GET_PENDING' }, (res) => {
  const statusEl = document.getElementById('status');
  const item = res && res.item;
  if (item) {
    statusEl.innerHTML =
      '<strong>Listo para autollenar:</strong><br/>' +
      item.title +
      '<br/>Precio: ' +
      item.price;
  }
});

document.getElementById('open-fb').addEventListener('click', () => {
  chrome.tabs.create({ url: 'https://www.facebook.com/marketplace/create/item' });
});

document.getElementById('clear-btn').addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'MERCATO_CLEAR_PENDING' }, () => {
    document.getElementById('status').textContent = 'Cola limpiada.';
  });
});
`;

  const readmeTxt = `MERCATO -> FACEBOOK MARKETPLACE AUTOFILL (EXTENSIÓN PRIVADA DE CHROME)
======================================================================

INSTALACIÓN EN 30 SEGUNDOS (SOLO SE HACE UNA VEZ):
1. Descomprime este archivo .zip en una carpeta fija de tu computadora (ej. Documentos/mercato-extension).
2. Abre Google Chrome y escribe en la barra de direcciones: chrome://extensions
3. Activa "Modo de desarrollador" (Developer mode) arriba a la derecha.
4. Haz clic en "Cargar descomprimida" (Load unpacked) y selecciona la carpeta descomprimida.
5. Recarga tu tienda Mercato. ¡Verás "Extensión conectada" automáticamente!

CÓMO USARLA:
- Publica un artículo en Mercato y haz clic en "Autollenar en Facebook Marketplace".
- Chrome abrirá facebook.com/marketplace/create/item y rellenará automáticamente el Título, Precio, Descripción y Ubicación (y adjuntará tus fotos subidas si el navegador lo permite).
- Selecciona la Categoría y Condición sugeridas en la ventanita de Mercato, revisa tus fotos y haz clic en Publicar.
`;

  return {
    'mercato-fb-autofill/manifest.json': manifestJson,
    'mercato-fb-autofill/background.js': backgroundJs,
    'mercato-fb-autofill/mercato-bridge.js': mercatoBridgeJs,
    'mercato-fb-autofill/fb-autofill.js': fbAutofillJs,
    'mercato-fb-autofill/popup.html': popupHtml,
    'mercato-fb-autofill/popup.js': popupJs,
    'mercato-fb-autofill/README.txt': readmeTxt,
  };
}

export function downloadMercatoExtensionZip(): void {
  const files = buildExtensionFiles();
  const blob = createZipBlob(files);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'mercato-fb-autofill-extension.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Converts local/relative product images into lightweight JPEG data URLs so
 * the Chrome extension can pass them cleanly into Facebook Marketplace's file input.
 */
export async function resolveImagesToDataUrls(images: string[]): Promise<string[]> {
  const results: string[] = [];
  for (const src of images.slice(0, 4)) {
    if (!src || src.startsWith('builtin:')) continue;
    if (src.startsWith('data:image/')) {
      results.push(src);
      continue;
    }
    try {
      const res = await fetch(src);
      const blob = await res.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('read failed'));
        reader.readAsDataURL(blob);
      });
      if (dataUrl.startsWith('data:image/')) {
        results.push(dataUrl);
      }
    } catch {
      // Skip cross-origin image if blocked by CORS
    }
  }
  return results;
}

