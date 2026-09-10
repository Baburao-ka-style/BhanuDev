import { useState } from 'react';
import { Button, Loading, Notice, Tag } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, ListControls, Row, StatusTag } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api, qs } from '../../lib/api.js';
import { monthYear } from '../../lib/format.js';

export default function JournalList() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');

  const { data, error, loading, reload } = useApi(`/admin/blogs${qs({ q, status, limit: 100 })}`);
  const items = data?.items ?? [];

  async function remove(id) {
    await api.delete(`/admin/blogs/${id}`);
    reload();
  }

  return (
    <>
      <AdminHeader eyebrow="Journal" title="Notes and writing">
        <Button variant="brass" to="/admin/journal/new">New entry</Button>
      </AdminHeader>

      <ListControls q={q} onQ={setQ} status={status} onStatus={setStatus} placeholder="Title, excerpt, author" />

      <div style={{ marginTop: 'var(--sp-12)' }}>
        {loading && <Loading label="Loading entries" />}
        {error && <Notice tone="danger">{error.message}</Notice>}
        {!loading && !error && items.length === 0 && (
          <Notice>No entries match. Write one to get started.</Notice>
        )}

        {items.map((b) => (
          <Row
            key={b.id}
            to={`/admin/journal/${b.id}`}
            title={b.title}
            tags={
              <>
                <StatusTag status={b.status} />
                <Tag tone="brass">{b.kind}</Tag>
              </>
            }
            meta={[monthYear(b.publishedAt ?? b.createdAt), `${b.readingMinutes} min`].filter(Boolean).join(' · ')}
            actions={
              <>
                <Button size="sm" variant="ghost" to={`/admin/journal/${b.id}`}>Edit</Button>
                {b.status === 'published' && (
                  <Button size="sm" variant="ghost" href={`/journal/${b.slug}`} target="_blank" rel="noreferrer">
                    View
                  </Button>
                )}
                <DeleteButton onDelete={() => remove(b.id)} />
              </>
            }
          />
        ))}
        {items.length > 0 && <div style={{ borderTop: '1px solid var(--line-hairline)' }} />}
      </div>
    </>
  );
}
