import { useState } from 'react';
import { Button, Loading, Notice, Tag } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, ListControls, Row, StatusTag } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api, qs } from '../../lib/api.js';
import { employmentLabel, meta } from '../../lib/format.js';

export default function CareersList() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');

  const { data, error, loading, reload } = useApi(`/admin/jobs${qs({ q, status, limit: 100 })}`);
  const items = data?.items ?? [];

  async function remove(id) {
    await api.delete(`/admin/jobs/${id}`);
    reload();
  }

  return (
    <>
      <AdminHeader eyebrow="Careers" title="Open roles">
        <Button to="/admin/careers/new">New role</Button>
      </AdminHeader>

      <ListControls q={q} onQ={setQ} status={status} onStatus={setStatus} placeholder="Title, location, summary" />

      <div style={{ marginTop: 'var(--sp-12)' }}>
        {loading && <Loading label="Loading roles" />}
        {error && <Notice tone="danger">{error.message}</Notice>}
        {!loading && !error && items.length === 0 && (
          <Notice>No roles match. Post one to get started.</Notice>
        )}

        {items.map((j) => (
          <Row
            key={j.id}
            to={`/admin/careers/${j.id}`}
            title={j.title}
            tags={
              <>
                <StatusTag status={j.status} />
                <Tag tone="accent">{j.department}</Tag>
                {/* A published role past its closing date is off the public site
                    but still here — worth flagging so it isn't forgotten. */}
                {j.isClosed && <Tag tone="warn">closed</Tag>}
              </>
            }
            meta={meta(
              employmentLabel(j.employmentType),
              j.location,
              `${j.openings} ${j.openings === 1 ? 'opening' : 'openings'}`,
            )}
            actions={
              <>
                <Button size="sm" variant="ghost" to={`/admin/careers/${j.id}`}>Edit</Button>
                {j.status === 'published' && !j.isClosed && (
                  <Button size="sm" variant="ghost" href={`/careers/${j.slug}`} target="_blank" rel="noreferrer">
                    View
                  </Button>
                )}
                <DeleteButton onDelete={() => remove(j.id)} />
              </>
            }
          />
        ))}
        {items.length > 0 && <div style={{ borderTop: '1px solid var(--line-hairline)' }} />}
      </div>
    </>
  );
}
