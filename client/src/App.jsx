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
import ExpertiseList from './pages/admin/ExpertiseList.jsx';
import ExpertiseForm from './pages/admin/ExpertiseForm.jsx';
import DocumentsList from './pages/admin/DocumentsList.jsx';
import DocumentForm from './pages/admin/DocumentForm.jsx';

/** 404, in the public site's palette. */
function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-luxury-cream px-section font-sans font-light text-luxury-velvet">
      <div className="max-w-lg">
        <p className="font-sans text-[10px] font-medium uppercase tracking-[0.3em] text-luxury-velvet/65">Not found</p>
        <h1 className="mt-6 font-serif text-[clamp(2.1rem,4.4vw,3.6rem)] font-light leading-[1.06] tracking-[-0.015em]">
          That page does not exist.
        </h1>
        <Link
          to="/"
          className="mt-10 inline-block border border-luxury-velvet px-8 py-3.5 text-[11px] uppercase tracking-[0.16em] transition-colors duration-[420ms] hover:bg-luxury-velvet hover:text-luxury-cream"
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
        <Route path="expertise" element={<ExpertiseList />} />
        <Route path="expertise/:id" element={<ExpertiseForm />} />
        <Route path="documents" element={<DocumentsList />} />
        <Route path="documents/:id" element={<DocumentForm />} />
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
