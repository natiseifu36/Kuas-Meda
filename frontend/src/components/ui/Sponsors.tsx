import React from "react";

const sponsors = [
  { name: "BGI Ethiopia", logo: "src/assets/logos/bgi ethiopia.png" },
  { name: "EthioTelecom", logo: "src/assets/logos/ethiotelecom.png" },
  { name: "BGI Ethiopia", logo: "src/assets/logos/bgi ethiopia.png" },
  { name: "EthioTelecom", logo: "src/assets/logos/ethiotelecom.png" },
];

const Sponsors: React.FC = () => {
  return (
    <section className="py-16 bg-gray-50 dark:bg-slate-900 overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 text-center">
        <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-10">
          Our Sponsors
        </h2>

        <div className="relative w-full overflow-hidden">
          <div className="flex animate-scroll gap-12">
            {[...sponsors, ...sponsors].map((sponsor, index) => (
              <div
                key={index}
                className="flex items-center justify-center min-w-37.5"
              >
                <img
                  src={sponsor.logo}
                  alt={sponsor.name}
                  className="h-12 object-contain opacity-80 hover:opacity-100 transition"
                />
                <span className="ml-2 text-lg font-semibold text-gray-800 dark:text-white">
                  {sponsor.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Sponsors;
