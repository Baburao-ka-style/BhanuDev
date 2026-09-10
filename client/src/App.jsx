import { Link, Route, Routes } from 'react-router-dom';

import AdminLayout, { RequireAuth } from './components/admin/AdminLayout.jsx';

import BhanuMonograph from './pages/BhanuMonograph.jsx';

import Login from './pages/admin/Login.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import ProjectsList from './pages/admin/ProjectsList.jsx';
import ProjectForm from './pages/admin/ProjectForm.jsx';
import JournalList from './pages/admin/JournalList.jsx';
import JournalForm from './pages/admin/JournalForm.jsx';
import CareersList from './pages/admin/CareersList.jsx';
import CareersForm from './pages/admin/CareersForm.jsx';
import Enquiries from './pages/admin/Enquiries.jsx';
import SlidesList from './pages/admin/SlidesList.jsx';
import SlideForm from './pages/admin/SlideForm.jsx';

/**
 * 404 in the public site's palette. It sets the light ground itself because
 * base.css still paints <body> with the admin theme's dark background.
 */
function NotFound() {
  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        padding: '2rem',
        background: '#F9F8F5',
        color: '#1E1E1E',
        fontFamily: '"Jost", "Futura", system-ui, sans-serif',
        fontWeight: 300,
      }}
    >
      <div style={{ maxWidth: '32rem' }}>
        <p style={{ margin: 0, fontSize: 10, fontWeight: 500, letterSpacing: '0.3em', textTransform: 'uppercase', color: '#4E4D47' }}>
          Not found
        </p>
        <h1
          style={{
            margin: '1.5rem 0 0',
            color: '#1E1E1E',
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontWeight: 300,
            fontSize: 'clamp(2.1rem, 4.4vw, 3.6rem)',
            lineHeight: 1.06,
            letterSpacing: '-0.015em',
          }}
        >
          That page does not exist.
        </h1>
        <Link
          to="/"
          style={{
            display: 'inline-block',
            marginTop: '2.5rem',
            padding: '0.9rem 2rem',
            border: '1px solid #1E1E1E',
            color: '#1E1E1E',
            fontSize: 11,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            textDecoration: 'none',
          }}
        >
          Back to the site
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* The public site. One component renders every view; the path decides
          which. Real paths rather than pure component state, so the dashboard's
          View buttons deep link, the back button works, and pages are
          shareable. The three detail paths match what /admin links to. */}
      <Route path="/" element={<BhanuMonograph />} />
      <Route path="/projects" element={<BhanuMonograph />} />
      <Route path="/projects/:slug" element={<BhanuMonograph />} />
      <Route path="/expertise" element={<BhanuMonograph />} />
      <Route path="/about" element={<BhanuMonograph />} />
      <Route path="/journal" element={<BhanuMonograph />} />
      <Route path="/journal/:slug" element={<BhanuMonograph />} />
      <Route path="/careers" element={<BhanuMonograph />} />
      <Route path="/careers/:slug" element={<BhanuMonograph />} />
      <Route path="/contact" element={<BhanuMonograph />} />

      {/* Login sits outside AdminLayout so it renders without the admin chrome. */}
      <Route path="/admin/login" element={<Login />} />

      <Route
        path="/admin"
        element={
          <RequireAuth>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="slides" element={<SlidesList />} />
        <Route path="slides/:id" element={<SlideForm />} />
        <Route path="projects" element={<ProjectsList />} />
        <Route path="projects/:id" element={<ProjectForm />} />
        <Route path="journal" element={<JournalList />} />
        <Route path="journal/:id" element={<JournalForm />} />
        <Route path="careers" element={<CareersList />} />
        <Route path="careers/:id" element={<CareersForm />} />
        <Route path="enquiries" element={<Enquiries />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
