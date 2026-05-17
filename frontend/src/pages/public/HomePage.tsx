// frontend/src/pages/public/HomePage.tsx
import React, { useEffect } from "react";
import Banner from "../../components/ui/banner";
import ContactSection from "../../components/ui/Contact";
import Sponsors from "../../components/ui/Sponsors";

const HomePage: React.FC = () => {
  useEffect(() => {
    localStorage.removeItem("selectedDate");
  }, []);
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 transition-colors duration-300">
      <Banner />

      <div className="max-w-6xl mx-auto px-6 py-16 space-y-24">
        {/* About Section */}
        <section
          id="about"
          className="space-y-6 text-center scroll-mt-24 py-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
            About Kuas-Meda
          </h2>
          <p className="text-gray-600 dark:text-gray-300 max-w-3xl mx-auto text-lg leading-relaxed">
            Welcome to Kuas-Meda, a platform that makes football field booking
            simple and fast. Our website helps players find available football
            fields and reserve them easily. Whether you want to play with
            friends, organize a match, or train with your team, Kuas-Meda helps
            you book the right field without hassle. Our goal is to make
            football more accessible and enjoyable for everyone. ⚽
          </p>
        </section>

        <Sponsors />

        {/* Services Section */}
        <section id="services" className="scroll-mt-24 py-16 px-6">
          <div className="max-w-6xl mx-auto text-center">
            <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-12">
              Services of Kuas-Meda
            </h2>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  title: "Easy Booking",
                  desc: "Reserve your pitch in seconds with real-time availability.",
                },
                {
                  title: "Top Quality Fields",
                  desc: "Well-maintained turf, lighting, and secure locations.",
                },
                {
                  title: "Flexible Hours",
                  desc: "Morning games or night matches under the lights.",
                },
              ].map((item, index) => (
                <div
                  key={index}
                  className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300"
                >
                  <h3 className="text-xl font-semibold text-green-600 dark:text-green-400 mb-3">
                    {item.title}
                  </h3>

                  <p className="text-gray-600 dark:text-gray-300">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <ContactSection />
      </div>
    </div>
  );
};

export default HomePage;
