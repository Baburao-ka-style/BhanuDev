import { useState } from 'react';
import { Button, Loading, Notice } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, ListControls, Row, StatusTag } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api, qs } from '../../lib/api.js';

export default function TestimonialsList() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');

  const { data, error, loading, reload } = useApi(`/admin/testimonials${qs({ q, status, limit: 100 })}`);
  const items = data?.items ?? [];

  async function remove(id) {
    await api.delete(`/admin/testimonials/${id}`);
    reload();
  }

  return (
    <>
      <AdminHeader eyebrow="Testimonials" title="Client words on the expertise page">
        <Button to="/admin/testimonials/new">New testimonial</Button>
      </AdminHeader>

      <Notice style={{ marginTop: 'var(--sp-8)' }}>
        Published testimonials appear under the process on the expertise page, in the
        order below. Two or three read best. The ones that persuade are about budget,
        schedule and problems solved on site, in the client&apos;s own words.
      </Notice>

      <ListControls q={q} onQ={setQ} status={status} onStatus={setStatus} placeholder="Name or words" />

      <div style={{ marginTop: 'var(--sp-12)' }}>
        {loading && <Loading label="Loading the testimonials" />}
        {error && <Notice tone="danger">{error.message}</Notice>}
        {!loading && !error && items.length === 0 && (
          <Notice>No testimonials yet. The expertise page leaves the section out until one is published.</Notice>
        )}

        {items.map((t) => (
          <Row
            key={t.id}
            to={`/admin/testimonials/${t.id}`}
            title={t.name}
            meta={[t.context, t.quote.length > 90 ? `${t.quote.slice(0, 90)}…` : t.quote].filter(Boolean).join('  ')}
            tags={<StatusTag status={t.status} />}
            actions={
              <>
                <Button size="sm" variant="ghost" to={`/admin/testimonials/${t.id}`}>Edit</Button>
                <DeleteButton onDelete={() => remove(t.id)} />
              </>
            }
          />
        ))}
      </div>
    </>
  );
}
