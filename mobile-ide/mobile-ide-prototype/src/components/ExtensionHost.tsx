/**
 * ExtensionHost — mounts one hidden WebView per active extension.
 *
 * Routes postMessage from each WebView back to the host app.
 * Rendered hidden (height: 0) in App.tsx below the visible layout.
 */

import React, { useCallback, useRef } from 'react';
import { View } from 'react-native';
import WebView from 'react-native-webview';
import type { WebView as WebViewType } from 'react-native-webview';
import {
  buildSandboxHtml,
  ExtensionRegistry,
  type ExtensionManifest,
  type ExtensionMessage,
} from '../extensions/sandbox';

function isTextPayload(p: unknown): p is { text: string } {
  return typeof p === 'object' && p !== null && typeof (p as Record<string, unknown>).text === 'string';
}

function isErrorPayload(p: unknown): p is { message: string } {
  return typeof p === 'object' && p !== null && typeof (p as Record<string, unknown>).message === 'string';
}

export interface ExtensionHostProps {
  manifests: ExtensionManifest[];
  onGetEditorContent: () => string;
  onReplaceEditorContent: (text: string) => void;
  onShowMessage: (text: string) => void;
  onShowError: (text: string) => void;
}

export default function ExtensionHost({
  manifests,
  onGetEditorContent,
  onReplaceEditorContent,
  onShowMessage,
  onShowError,
}: ExtensionHostProps) {
  // react-native-webview 14: ref is the imperative handle, not the component.
  const refs = useRef<Record<string, any | null>>({});

  const handleMessage = useCallback(
    (extensionId: string, data: string) => {
      let msg: ExtensionMessage;
      try {
        msg = JSON.parse(data) as ExtensionMessage;
      } catch {
        return;
      }

      ExtensionRegistry.dispatch(msg);

      switch (msg.type) {
        case 'showMessage': {
          if (isTextPayload(msg.payload)) onShowMessage(msg.payload.text);
          break;
        }
        case 'showError': {
          if (isTextPayload(msg.payload)) onShowError(msg.payload.text);
          break;
        }
        case 'getEditorContent': {
          const content = onGetEditorContent();
          const ref = refs.current[extensionId];
          if (ref && msg.requestId) {
            const responseData = JSON.stringify({ requestId: msg.requestId, payload: content });
            ref.injectJavaScript(
              `window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(responseData)}}));true;`
            );
          }
          break;
        }
        case 'replaceEditorContent': {
          if (isTextPayload(msg.payload)) onReplaceEditorContent(msg.payload.text);
          break;
        }
        case 'error': {
          if (isErrorPayload(msg.payload)) onShowError(`Extension error: ${msg.payload.message}`);
          break;
        }
        default:
          // registerCommand, executeCommand, log — dispatched to ExtensionRegistry above;
          // no additional host-side action needed.
          break;
      }
    },
    [onGetEditorContent, onReplaceEditorContent, onShowMessage, onShowError],
  );

  if (manifests.length === 0) return null;

  return (
    <View style={{ height: 0, overflow: 'hidden' }}>
      {manifests.map((manifest) => (
        <WebView
          key={manifest.id}
          testID={`exthost-webview-${manifest.id}`}
          ref={(r) => { refs.current[manifest.id] = r; }}
          source={{ html: buildSandboxHtml(manifest) }}
          onMessage={(event) => handleMessage(manifest.id, event.nativeEvent.data)}
          javaScriptEnabled
          style={{ width: 1, height: 1 }}
        />
      ))}
    </View>
  );
}
