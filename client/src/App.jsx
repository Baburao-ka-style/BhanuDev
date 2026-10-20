import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';

import AdminLayout, { RequireAuth } from './components/admin/AdminLayout.jsx';

import BhanuMonograph from './pages/BhanuMonograph.jsx';

// Login is eager: it is the one admin screen a signed-out visitor reaches,
// and the render check reads its copy on the server.
import Login from './pages/admin/Login.jsx';

// The dashboard's pages load on demand, so none of their code reaches a
// visitor to the public site. RequireAuth shows its own "checking" state
// first, so the moment a page's chunk takes to arrive is never blank.
const Dashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const ProjectsList = lazy(() => import('./pages/admin/ProjectsList.jsx'));
const ProjectForm = lazy(() => import('./pages/admin/ProjectForm.jsx'));
const JournalList = lazy(() => import('./pages/admin/JournalList.jsx'));
const JournalForm = lazy(() => import('./pages/admin/JournalForm.jsx'));
const CareersList = lazy(() => import('./pages/admin/CareersList.jsx'));
const CareersForm = lazy(() => import('./pages/admin/CareersForm.jsx'));
const Enquiries = lazy(() => import('./pages/admin/Enquiries.jsx'));
const SlidesList = lazy(() => import('./pages/admin/SlidesList.jsx'));
const SlideForm = lazy(() => import('./pages/admin/SlideForm.jsx'));
const ExpertiseList = lazy(() => import('./pages/admin/ExpertiseList.jsx'));
const ExpertiseForm = lazy(() => import('./pages/admin/ExpertiseForm.jsx'));
const DocumentsList = lazy(() => import('./pages/admin/DocumentsList.jsx'));
const DocumentForm = lazy(() => import('./pages/admin/DocumentForm.jsx'));
const ClientsList = lazy(() => import('./pages/admin/ClientsList.jsx'));
const ClientForm = lazy(() => import('./pages/admin/ClientForm.jsx'));
const TestimonialsList = lazy(() => import('./pages/admin/TestimonialsList.jsx'));
const TestimonialForm = lazy(() => import('./pages/admin/TestimonialForm.jsx'));

const admin = (Page) => (
  <Suspense fallback={null}>
    <Page />
  </Suspense>
);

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
        <Route index element={admin(Dashboard)} />
        <Route path="slides" element={admin(SlidesList)} />
        <Route path="slides/:id" element={admin(SlideForm)} />
        <Route path="projects" element={admin(ProjectsList)} />
        <Route path="projects/:id" element={admin(ProjectForm)} />
        <Route path="expertise" element={admin(ExpertiseList)} />
        <Route path="expertise/:id" element={admin(ExpertiseForm)} />
        <Route path="documents" element={admin(DocumentsList)} />
        <Route path="documents/:id" element={admin(DocumentForm)} />
        <Route path="clients" element={admin(ClientsList)} />
        <Route path="clients/:id" element={admin(ClientForm)} />
        <Route path="testimonials" element={admin(TestimonialsList)} />
        <Route path="testimonials/:id" element={admin(TestimonialForm)} />
        <Route path="journal" element={admin(JournalList)} />
        <Route path="journal/:id" element={admin(JournalForm)} />
        <Route path="careers" element={admin(CareersList)} />
        <Route path="careers/:id" element={admin(CareersForm)} />
        <Route path="enquiries" element={admin(Enquiries)} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
