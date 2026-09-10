/**
 * Renders every route through react-dom/server. Serving the SPA shell only
 * proves Vite is up — this proves each page module imports cleanly and renders
 * without throwing, which is the part a plain HTTP check cannot see.
 *
 * Built and run by `npm run check:render` in the client workspace.
 */
import { renderToString } from 'react-dom/server';
// React Router 7 dropped the `react-router-dom/server` entry point; StaticRouter
// is exported from `react-router` itself now.
import { StaticRouter } from 'react-router';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

export function render(path) {
  return renderToString(
    <StaticRouter location={path}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </StaticRouter>,
  );
}
