// frontend/src/components/ui/Banner.tsx
import React, { useState, useEffect } from "react";
import { Button } from "antd";
import { Link } from "react-router-dom";
import footballField1 from "../../assets/images/football_field.jpg";
import footballField2 from "../../assets/images/football_field2.jpg";
import footballField4 from "../../assets/images/football_field4.jpg";

const images = [footballField1, footballField2, footballField4];

const Banner: React.FC = () => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full h-[62vh] min-h-[420px] max-h-[700px] overflow-hidden sm:h-[68vh]">
      {images.map((img, index) => (
        <div
          key={img}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            index === current ? "opacity-100 z-10" : "opacity-0"
          }`}
        >
          <img
            src={img}
            alt="Football field"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-r from-black/70 via-black/40 to-black/60 flex items-center">
            <div className="mx-auto w-full max-w-7xl px-5 text-white sm:px-8">
              <h1 className="mb-5 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl md:text-6xl">
                Find Your Field <br /> Book Your Match
              </h1>
              <p className="mb-8 max-w-xl text-base leading-relaxed text-gray-100 sm:text-lg md:text-xl">
                Choose an available football field and reserve your match in advance.
              </p>
              <Link to="/booknow">
                <Button
                  type="primary"
                  size="large"
                  className="h-12 rounded-xl px-8 font-semibold shadow-lg transition-transform hover:-translate-y-0.5"
                >
                  Book a Field
                </Button>
              </Link>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default Banner;
