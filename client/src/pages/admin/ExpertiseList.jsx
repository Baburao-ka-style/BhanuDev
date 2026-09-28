import { useState } from 'react';
import { Button, Loading, Notice } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, ListControls, Row, StatusTag } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api, qs } from '../../lib/api.js';

export default function ExpertiseList() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');

  const { data, error, loading, reload } = useApi(`/admin/services${qs({ q, status, limit: 100 })}`);
  const items = data?.items ?? [];

  async function remove(id) {
    await api.delete(`/admin/services/${id}`);
    reload();
  }

  // What the public page will call each one. Published bays are numbered by
  // their position, so the list can show the number a visitor will see.
  const published = items.filter((s) => s.status === 'published');
  const numberFor = (s) => {
    const i = published.findIndex((p) => p.id === s.id);
    return i === -1 ? null : `Bay ${String(i + 1).padStart(2, '0')}`;
  };

  return (
    <>
      <AdminHeader eyebrow="Expertise" title="The bays of capability">
        <Button to="/admin/expertise/new">New bay</Button>
      </AdminHeader>

      <Notice style={{ marginTop: 'var(--sp-8)' }}>
        These are the chapters on the Expertise page, the cards on the home page,
        and the Expertise menu in the site navigation. They are numbered by the
        order below, so removing one renumbers the rest rather than leaving a gap.
      </Notice>

      <ListControls q={q} onQ={setQ} status={status} onStatus={setStatus} placeholder="Title or copy" />

      <div style={{ marginTop: 'var(--sp-12)' }}>
        {loading && <Loading label="Loading the bays" />}
        {error && <Notice tone="danger">{error.message}</Notice>}
        {!loading && !error && items.length === 0 && (
          <Notice>
            No bays yet. The Expertise page and the home page services section stay
            empty until there is at least one published.
          </Notice>
        )}

        {items.map((s) => (
          <Row
            key={s.id}
            to={`/admin/expertise/${s.id}`}
            title={s.title}
            meta={[numberFor(s), `${(s.lines ?? []).length} points`].filter(Boolean).join('  ')}
            tags={
              <>
                <StatusTag status={s.status} />
                {!s.image && (
                  <span style={{ font: '400 var(--fs-caption)/1 var(--font-ui)', letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--amber-500)' }}>
                    No image
                  </span>
                )}
              </>
            }
            actions={
              <>
                <Button size="sm" variant="ghost" to={`/admin/expertise/${s.id}`}>Edit</Button>
                <DeleteButton onDelete={() => remove(s.id)} />
              </>
            }
          />
        ))}
      </div>
    </>
  );
}
