// frontend/src/components/ui/Footer.tsx
import React from "react";

const Footer: React.FC = () => (
  <footer className="bg-gray-950 text-gray-300 py-3 dark">
    <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-2">
      <div className="flex flex-col md:flex-row gap-4 md:gap-8 items-center">
        <p className="text-white text-base font-bold">⚽ Kuas-Meda</p>
        <p className="text-gray-400 text-center">
          Connecting fields & players seamlessly
        </p>
      </div>

      <div className="flex gap-3 md:gap-4">
        <a href="natiseifu36@gmail.com" className="hover:text-white">
          📧
        </a>
        <a href="tel:+251989949136" className="hover:text-white">
          📞
        </a>
        <a href="https://instagram.com" className="hover:text-white">
          📸
        </a>
      </div>
    </div>
    <p className="text-gray-500 text-xs text-center mt-2">
      © 2026 Kuas-Meda. All Rights Reserved.
    </p>
  </footer>
);

export default Footer;
