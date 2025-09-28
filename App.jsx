import React, { useEffect, useRef, useState } from 'react';
import Quill from 'quill';
import 'quill/dist/quill.snow.css';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { QuillBinding } from 'y-quill';

export default function App() {
  const editorRef = useRef(null);
  const [status, setStatus] = useState('disconnected');
  const [users, setUsers] = useState([]);

  useEffect(() => {
    if (!editorRef.current) return;

    const quill = new Quill(editorRef.current, {
      theme: 'snow',
      modules: {
        toolbar: [['bold', 'italic', 'underline'], [{ header: [1, 2, 3, false] }], ['link', 'image']],
      },
    });

    const ydoc = new Y.Doc();
    const provider = new WebsocketProvider('ws://localhost:1234', 'my-document-room', ydoc);

    const ytext = ydoc.getText('quill');
    const binding = new QuillBinding(ytext, quill, provider.awareness);

    provider.awareness.setLocalStateField('user', {
      name: `User-${Math.floor(Math.random() * 1000)}`,
    });

    const handleStatus = (event) => setStatus(event.status);
    provider.on('status', handleStatus);

    const handleAwarenessChange = () => {
      const states = Array.from(provider.awareness.getStates().values());
      setUsers(states.map((s, i) => ({ id: i, name: s.user?.name || 'Anonymous' })));
    };
    provider.awareness.on('change', handleAwarenessChange);

    return () => {
      binding.destroy();
      provider.destroy();
      ydoc.destroy();
    };
  }, []);

  return (
    <div style={{ padding: 16, fontFamily: 'sans-serif' }}>
      <h1>Realtime Doc</h1>
      <div style={{ marginBottom: 8 }}>
        <strong>Connection:</strong> {status}
      </div>
      <div style={{ marginBottom: 8 }}>
        <strong>Active users:</strong>
        <ul>
          {users.map((u) => (
            <li key={u.id}>{u.name}</li>
          ))}
        </ul>
      </div>
      <div ref={editorRef} style={{ height: '60vh', background: 'white' }} />
    </div>
  );
}
