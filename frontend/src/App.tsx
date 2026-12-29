import React, { Component, lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { NOT_FOUND_PAGE, PAGES } from "../../shared/pages";
import { QuizSubscriptionModal } from "./components/quiz/QuizSubscriptionModal";
import { AppProvider, useApp } from "./context/AppContext";
import { ForgotPasswordPage, ResetPasswordPage } from "./pages/PasswordPages";
import { ExercisesPage } from "./pages/ExercisesPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PricingPage } from "./pages/PricingPage";

// Visitors never need these two, so they are not part of the first download.
const ClientAreaPage = lazy(() =>
  import("./pages/ClientAreaPage").then((m) => ({ default: m.ClientAreaPage }))
);
const AdminDashboardPage = lazy(() =>
  import("./pages/admin/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage }))
);

/** Keeps the tab title, the scroll position and the quiz window in step with the address. */
function PageEffects() {
  const { lang, setIsQuizModalOpen } = useApp();
  const { pathname, hash, key } = useLocation();
  const navigation = useNavigationType();

  useEffect(() => {
    document.title = (PAGES[pathname.replace(/(.)\/+$/, "$1")] ?? NOT_FOUND_PAGE).title[lang];
  }, [pathname, lang]);

  useEffect(() => setIsQuizModalOpen(false), [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
    // On back and forward the browser restores the position itself.
    else if (navigation !== "POP") window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash, key, navigation]);

  return null;
}

class ErrorBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="font-bold">حدث خطأ غير متوقع. | Something went wrong.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-6 py-3 rounded-xl bg-blue-600 font-black"
        >
          إعادة التحميل | Reload
        </button>
      </div>
    );
  }
}

function Loading() {
  const { lang } = useApp();
  return (
    <div className="min-h-screen flex items-center justify-center font-bold" role="status">
      {lang === "ar" ? "جاري التحميل..." : "Loading..."}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <PageEffects />
          <QuizSubscriptionModal />
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/exercises" element={<ExercisesPage />} />
              <Route path="/client" element={<ClientAreaPage />} />
              <Route path="/login" element={<Navigate to="/client" replace />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
