import React from "react";
import { Navbar } from "../components/layout/Navbar";
import { Footer } from "../components/layout/Footer";
import { HomeSections } from "../components/home/HomeSections";
import { PricingSection } from "../components/pricing/PricingSection";
import { ExerciseLibrarySection } from "../components/exercises/ExerciseLibrarySection";


export function HomePage() {
  return (
    <div className="min-h-screen bg-brand-black text-white selection:bg-blue-600 selection:text-white">
      <Navbar />
      <main>
        <HomeSections />
        <PricingSection />
        <ExerciseLibrarySection />
      </main>
      <Footer />
    </div>
  );
}

