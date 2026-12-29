import { Link } from "react-router-dom";
import { Footer } from "../components/layout/Footer";
import { Navbar } from "../components/layout/Navbar";
import { useApp } from "../context/AppContext";

export function NotFoundPage() {
  const { lang } = useApp();
  return (
    <div className="min-h-screen bg-brand-black text-white">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
        <p className="font-display text-7xl font-black text-brand-blue">404</p>
        <h1 className="text-2xl sm:text-4xl font-black">
          {lang === "ar" ? "الصفحة غير موجودة" : "Page not found"}
        </h1>
        <p className="text-brand-grey">
          {lang === "ar"
            ? "ربما تغير الرابط أو كُتب بشكل غير صحيح."
            : "The link may have changed or been typed incorrectly."}
        </p>
        <Link to="/" className="inline-block px-7 py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 font-black">
          {lang === "ar" ? "العودة إلى الرئيسية" : "Back to the home page"}
        </Link>
      </main>
      <Footer />
    </div>
  );
}
