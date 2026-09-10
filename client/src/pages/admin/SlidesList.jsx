import { useState } from 'react';
import { Button, Loading, Notice } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, ListControls, Row, StatusTag } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api, qs } from '../../lib/api.js';

const fmt = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

/**
 * Says, in words, whether a slide is on the site right now. Status alone is not
 * the answer once a slide can be scheduled: a published slide outside its
 * window is not served, and that is otherwise invisible from a list.
 */
function windowState(slide) {
  const now = new Date();
  const starts = slide.startsAt ? new Date(slide.startsAt) : null;
  const ends = slide.endsAt ? new Date(slide.endsAt) : null;

  if (slide.status !== 'published') return null;
  if (starts && starts > now) return `Scheduled for ${fmt(slide.startsAt)}`;
  if (ends && ends < now) return `Ended ${fmt(slide.endsAt)}`;
  if (ends) return `Live until ${fmt(slide.endsAt)}`;
  return 'Live now';
}

export default function SlidesList() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');

  const { data, error, loading, reload } = useApi(
    `/admin/slides${qs({ q, status, limit: 100 })}`,
  );
  const items = data?.items ?? [];

  async function remove(id) {
    await api.delete(`/admin/slides/${id}`);
    reload();
  }

  return (
    <>
      <AdminHeader eyebrow="Carousel" title="The home page hero">
        <Button to="/admin/slides/new">New slide</Button>
      </AdminHeader>

      <Notice style={{ marginTop: 'var(--sp-8)' }}>
        Slides lead the hero carousel, in the order below. The projects marked
        &ldquo;feature on the home page&rdquo; follow them. Adding a slide never removes a project.
      </Notice>

      <ListControls
        q={q}
        onQ={setQ}
        status={status}
        onStatus={setStatus}
        placeholder="Title or caption"
      />

      <div style={{ marginTop: 'var(--sp-12)' }}>
        {loading && <Loading label="Loading slides" />}
        {error && <Notice tone="danger">{error.message}</Notice>}
        {!loading && !error && items.length === 0 && (
          <Notice>
            No slides yet. The carousel is showing featured projects on their own.
            Add one for an offer or an announcement.
          </Notice>
        )}

        {items.map((s) => {
          const state = windowState(s);
          return (
            <Row
              key={s.id}
              to={`/admin/slides/${s.id}`}
              title={s.title}
              meta={[s.caption, state].filter(Boolean).join('  ')}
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
                  <Button size="sm" variant="ghost" to={`/admin/slides/${s.id}`}>Edit</Button>
                  <DeleteButton onDelete={() => remove(s.id)} />
                </>
              }
            />
          );
        })}
      </div>
    </>
  );
}
