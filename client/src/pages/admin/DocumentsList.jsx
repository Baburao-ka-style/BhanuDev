import { useState } from 'react';
import { Button, Loading, Notice } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, ListControls, Row, StatusTag } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api, qs } from '../../lib/api.js';
import { formatBytes } from '../../lib/format.js';

export default function DocumentsList() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');

  const { data, error, loading, reload } = useApi(`/admin/documents${qs({ q, status, limit: 100 })}`);
  const items = data?.items ?? [];

  async function remove(id) {
    await api.delete(`/admin/documents/${id}`);
    reload();
  }

  return (
    <>
      <AdminHeader eyebrow="Downloads" title="Files on the About page">
        <Button to="/admin/documents/new">New download</Button>
      </AdminHeader>

      <Notice style={{ marginTop: 'var(--sp-8)' }}>
        Published files are listed on the About page, in the order below. Deleting
        a row removes the link; the uploaded file itself stays on disk.
      </Notice>

      <ListControls q={q} onQ={setQ} status={status} onStatus={setStatus} placeholder="Title" />

      <div style={{ marginTop: 'var(--sp-12)' }}>
        {loading && <Loading label="Loading the downloads" />}
        {error && <Notice tone="danger">{error.message}</Notice>}
        {!loading && !error && items.length === 0 && (
          <Notice>No files yet. The About page shows its downloads section only once there is one.</Notice>
        )}

        {items.map((d) => (
          <Row
            key={d.id}
            to={`/admin/documents/${d.id}`}
            title={d.title}
            meta={[formatBytes(d.size), d.file].filter(Boolean).join('  ')}
            tags={
              <>
                <StatusTag status={d.status} />
                {!d.file && (
                  <span style={{ font: '400 var(--fs-caption)/1 var(--font-ui)', letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--amber-500)' }}>
                    No file
                  </span>
                )}
              </>
            }
            actions={
              <>
                <Button size="sm" variant="ghost" href={d.file} target="_blank" rel="noopener noreferrer">Open</Button>
                <Button size="sm" variant="ghost" to={`/admin/documents/${d.id}`}>Edit</Button>
                <DeleteButton onDelete={() => remove(d.id)} />
              </>
            }
          />
        ))}
      </div>
    </>
  );
}
