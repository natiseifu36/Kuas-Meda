// frontend/src/components/banner.tsx
import React, { useState, useEffect } from "react";
import { Button } from "antd";
import { Link } from "react-router-dom";

const images: string[] = [
  "football_field.jpg",
  "football_field2.jpg",
  "football_field4.jpg",
];

const Banner: React.FC = () => {
  const [current, setCurrent] = useState<number>(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full h-[75vh] overflow-hidden">
      {images.map((img, index) => (
        <div
          key={index}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            index === current ? "opacity-100 z-10" : "opacity-0"
          }`}
        >
          <img
            src={`src/assets/images/${img}`}
            alt="football field"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-r from-black/70 via-black/40 to-black/60 flex items-center">
            <div className="max-w-7xl mx-auto px-6 text-white">
              <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6">
                Book Your Match <br /> Under the Lights
              </h1>
              <p className="text-lg md:text-xl mb-8 text-gray-200 max-w-xl">
                Find the perfect football field near you and reserve your spot
                in seconds.
              </p>

              <Link to="/booknow">
                <Button
                  type="primary"
                  size="large"
                  className="h-12 px-8 rounded-xl font-semibold shadow-lg"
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
