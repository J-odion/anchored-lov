import { lazy, Suspense, useEffect } from "react";
import { Navigate, Routes, Route, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { ConfirmDialogProvider } from "./components/ui/confirm-dialog";
import Layout, { NotFoundComponent } from "./Layout";
import Home from "./routes/index";
import About from "./routes/about";
import Services from "./routes/services";
import OurStory from "./routes/our-story";
import Contact from "./routes/contact";
import Book from "./routes/book";

const Projects = lazy(() => import("./routes/projects"));
const PublicFormPage = lazy(() => import("./routes/public-form"));
const AdminLogin = lazy(() => import("./routes/admin-login"));
const AdminDashboard = lazy(() => import("./routes/admin"));
const AdminContactProfile = lazy(
  () => import("./routes/admin-contact-profile"),
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

function RouteFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center gap-2 text-muted-foreground text-sm">
      <Loader2 className="h-5 w-5 animate-spin text-maroon" />
      Loading...
    </div>
  );
}

export default function App() {
  return (
    <ConfirmDialogProvider>
      <ScrollToTop />
      <Routes>
        <Route
          path="/admin/login"
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminLogin />
            </Suspense>
          }
        />
        <Route
          path="/admin"
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminDashboard />
            </Suspense>
          }
        />
        <Route path="/admin/crm" element={<Navigate to="/admin" replace />} />
        <Route
          path="/admin/contacts/:id"
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminContactProfile />
            </Suspense>
          }
        />
        <Route
          path="/forms/:slug"
          element={
            <Suspense fallback={<RouteFallback />}>
              <PublicFormPage />
            </Suspense>
          }
        />
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="services" element={<Services />} />
          <Route path="our-story" element={<OurStory />} />
          <Route path="contact" element={<Contact />} />
          <Route path="book" element={<Book />} />
          <Route
            path="projects"
            element={
              <Suspense fallback={<RouteFallback />}>
                <Projects />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFoundComponent />} />
        </Route>
      </Routes>
    </ConfirmDialogProvider>
  );
}
