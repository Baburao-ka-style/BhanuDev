import { useState } from 'react';
import { Button, Loading, Notice } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, ListControls, Row, StatusTag } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api, qs } from '../../lib/api.js';

export default function ClientsList() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');

  const { data, error, loading, reload } = useApi(`/admin/clients${qs({ q, status, limit: 100 })}`);
  const items = data?.items ?? [];

  async function remove(id) {
    await api.delete(`/admin/clients/${id}`);
    reload();
  }

  return (
    <>
      <AdminHeader eyebrow="Clients" title="The marquee on the home page">
        <Button to="/admin/clients/new">New client</Button>
      </AdminHeader>

      <Notice style={{ marginTop: 'var(--sp-8)' }}>
        Published clients scroll across the home page in the order below. With six
        or more the marquee splits into two rows running in opposite directions.
        A client without a logo shows its initials instead.
      </Notice>

      <ListControls q={q} onQ={setQ} status={status} onStatus={setStatus} placeholder="Name or caption" />

      <div style={{ marginTop: 'var(--sp-12)' }}>
        {loading && <Loading label="Loading the clients" />}
        {error && <Notice tone="danger">{error.message}</Notice>}
        {!loading && !error && items.length === 0 && (
          <Notice>No clients yet. The home page shows an empty marquee until one is published.</Notice>
        )}

        {items.map((c) => (
          <Row
            key={c.id}
            to={`/admin/clients/${c.id}`}
            title={c.name}
            meta={[c.caption, `Order ${c.order}`].filter(Boolean).join('  ')}
            tags={
              <>
                <StatusTag status={c.status} />
                {!c.logo && (
                  <span style={{ font: '400 var(--fs-caption)/1 var(--font-ui)', letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--bone-300)' }}>
                    Initials
                  </span>
                )}
              </>
            }
            actions={
              <>
                <Button size="sm" variant="ghost" to={`/admin/clients/${c.id}`}>Edit</Button>
                <DeleteButton onDelete={() => remove(c.id)} />
              </>
            }
          />
        ))}
      </div>
    </>
  );
}
