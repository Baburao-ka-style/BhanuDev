import { Link } from 'react-router-dom';
import { Button, Loading, Notice, StatBlock, Tag, EYEBROW } from '../../components/ds/index.jsx';
import { useApi } from '../../lib/useApi.js';
import { dateTime } from '../../lib/format.js';

const STATUS_TONE = { new: 'accent', read: 'neutral', responded: 'ok', archived: 'neutral' };

export default function Dashboard() {
  const { data, error, loading } = useApi('/admin/stats');

  if (loading) return <Loading label="Loading overview" />;
  if (error) return <Notice tone="danger">Could not load the overview: {error.message}</Notice>;

  const cards = [
    { label: 'Projects published', value: data.projects.published, sub: `${data.projects.drafts} in draft`, to: '/admin/projects' },
    { label: 'Journal published', value: data.blogs.published, sub: `${data.blogs.drafts} in draft`, to: '/admin/journal' },
    {
      label: 'Roles open',
      value: data.jobs.open,
      // Published-but-closed roles are invisible publicly and easy to forget.
      sub: [
        `${data.jobs.drafts} in draft`,
        data.jobs.published - data.jobs.open > 0 ? `${data.jobs.published - data.jobs.open} closed` : null,
      ].filter(Boolean).join(' · '),
      to: '/admin/careers',
    },
    { label: 'Enquiries', value: data.enquiries.total, sub: `${data.enquiries.new} unread`, to: '/admin/enquiries' },
    { label: 'Applications', value: data.applications.total, sub: `${data.applications.new} unread`, to: '/admin/applications' },
  ];

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-8">
        <div>
          <div style={{ ...EYEBROW, color: 'var(--accent)' }}>Overview</div>
          <h1
            style={{
              margin: 'var(--sp-4) 0 0',
              font: 'var(--w-light) var(--fs-h1)/1.1 var(--font-display)',
              letterSpacing: 'var(--ls-display)',
              color: 'var(--bone-100)',
            }}
          >
            The studio at a glance
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" to="/admin/projects/new">New project</Button>
          <Button variant="brass" to="/admin/journal/new">New entry</Button>
          <Button variant="secondary" to="/admin/careers/new">New role</Button>
        </div>
      </header>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" style={{ marginTop: 'var(--sp-16)' }}>
        {cards.map((c) => (
          <Link
            key={c.label}
            to={c.to}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--line-hairline)',
              padding: 'var(--sp-10)',
              display: 'block',
            }}
          >
            <StatBlock value={c.value} label={c.label} />
            <div style={{ marginTop: 'var(--sp-4)', ...EYEBROW, letterSpacing: 'var(--ls-ui)', color: 'var(--bone-500)' }}>
              {c.sub}
            </div>
          </Link>
        ))}
      </div>

      <section style={{ marginTop: 'var(--sp-24)' }}>
        <div className="flex items-end justify-between gap-6">
          <h2
            style={{
              margin: 0,
              font: 'var(--w-light) var(--fs-h3)/1.2 var(--font-display)',
              color: 'var(--bone-100)',
            }}
          >
            Recent enquiries
          </h2>
          <Link to="/admin/enquiries" style={{ ...EYEBROW, letterSpacing: '.2em', color: 'var(--accent)' }}>
            All enquiries
          </Link>
        </div>

        {data.recentEnquiries.length === 0 ? (
          <Notice style={{ marginTop: 'var(--sp-8)' }}>No enquiries yet.</Notice>
        ) : (
          <div style={{ marginTop: 'var(--sp-8)' }}>
            {data.recentEnquiries.map((e) => (
              <Link
                key={e.id}
                to={`/admin/enquiries?open=${e.id}`}
                className="grid items-center gap-4 md:grid-cols-[1.2fr_1.6fr_auto_auto]"
                style={{ borderTop: '1px solid var(--line-hairline)', padding: 'var(--sp-5) 0' }}
              >
                <span style={{ font: 'var(--w-light) var(--fs-body)/1.4 var(--font-ui)', color: 'var(--bone-100)' }}>{e.name}</span>
                <span style={{ font: 'var(--w-light) var(--fs-small)/1.4 var(--font-ui)', color: 'var(--bone-400)' }}>
                  {e.subject || e.email}
                </span>
                <Tag tone={STATUS_TONE[e.status]}>{e.status}</Tag>
                <span style={{ ...EYEBROW, letterSpacing: 'var(--ls-ui)', color: 'var(--bone-500)', whiteSpace: 'nowrap' }}>
                  {dateTime(e.createdAt)}
                </span>
              </Link>
            ))}
            <div style={{ borderTop: '1px solid var(--line-hairline)' }} />
          </div>
        )}
      </section>
    </>
  );
}
