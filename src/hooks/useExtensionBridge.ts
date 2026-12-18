import { useCallback, useEffect, useState } from 'react';

export interface ExtensionAutofillPayload {
  title: string;
  price: string;
  fbCategory: string;
  fbCondition: string;
  location: string;
  description: string;
  images: string[];
}

/**
 * Detects whether the private Mercato Chrome Extension is installed in the browser
 * and provides a 1-click method to queue & autofill a listing on Facebook Marketplace.
 */
export function useExtensionBridge() {
  const [installed, setInstalled] = useState(false);
  const [extensionVersion, setExtensionVersion] = useState<string | null>(null);
  const [lastSentAt, setLastSentAt] = useState<number | null>(null);

  const pingExtension = useCallback(() => {
    window.postMessage({ source: 'MERCATO_WEBAPP', type: 'MERCATO_PING' }, '*');
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== window || !event.data) return;
      const { source, type, version } = event.data as {
        source?: string;
        type?: string;
        version?: string;
      };
      if (source !== 'MERCATO_EXT') return;

      if (type === 'MERCATO_PONG') {
        setInstalled(true);
        setExtensionVersion(version || '1.0.0');
      } else if (type === 'MERCATO_QUEUED') {
        setLastSentAt(Date.now());
      }
    };

    window.addEventListener('message', handleMessage);
    pingExtension();
    const retryTimer = window.setTimeout(pingExtension, 600);

    return () => {
      window.removeEventListener('message', handleMessage);
      window.clearTimeout(retryTimer);
    };
  }, [pingExtension]);

  const sendToFacebookAutofill = useCallback((payload: ExtensionAutofillPayload) => {
    window.postMessage(
      {
        source: 'MERCATO_WEBAPP',
        type: 'MERCATO_QUEUE_LISTING',
        payload,
      },
      '*'
    );
  }, []);

  return {
    installed,
    extensionVersion,
    lastSentAt,
    pingExtension,
    sendToFacebookAutofill,
  };
}
