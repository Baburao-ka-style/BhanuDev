import { useState } from 'react';
import { Button, Loading, Notice } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, ListControls, Row, StatusTag } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api, qs } from '../../lib/api.js';
import { meta } from '../../lib/format.js';

export default function ProjectsList() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');

  const { data, error, loading, reload } = useApi(
    `/admin/projects${qs({ q, status, limit: 100 })}`,
  );
  const items = data?.items ?? [];

  async function remove(id) {
    await api.delete(`/admin/projects/${id}`);
    reload();
  }

  return (
    <>
      <AdminHeader eyebrow="Projects" title="The portfolio">
        <Button to="/admin/projects/new">New project</Button>
      </AdminHeader>

      <ListControls
        q={q}
        onQ={setQ}
        status={status}
        onStatus={setStatus}
        placeholder="Title, client, location"
      />

      <div style={{ marginTop: 'var(--sp-12)' }}>
        {loading && <Loading label="Loading projects" />}
        {error && <Notice tone="danger">{error.message}</Notice>}
        {!loading && !error && items.length === 0 && (
          <Notice>No projects match. Create one to get started.</Notice>
        )}

        {items.map((p) => (
          <Row
            key={p.id}
            to={`/admin/projects/${p.id}`}
            title={p.title}
            tags={<StatusTag status={p.status} />}
            meta={meta(p.discipline, p.location, p.year, p.featured ? 'Featured' : null)}
            actions={
              <>
                <Button size="sm" variant="ghost" to={`/admin/projects/${p.id}`}>Edit</Button>
                {p.status === 'published' && (
                  <Button size="sm" variant="ghost" href={`/projects/${p.slug}`} target="_blank" rel="noreferrer">
                    View
                  </Button>
                )}
                <DeleteButton onDelete={() => remove(p.id)} />
              </>
            }
          />
        ))}
        {items.length > 0 && <div style={{ borderTop: '1px solid var(--line-hairline)' }} />}
      </div>
    </>
  );
}
