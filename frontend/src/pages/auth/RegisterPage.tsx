// frontend/src/pages/registration.tsx
import { Link } from "react-router-dom";
import React from "react";
import RegistrationForm from "../../components/forms/RegistrationForm";

export default function RegisterPage() {
  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-gray-50 dark:bg-slate-900 transition-colors duration-300">
      {/* Left Image Section */}
      <div className="hidden md:flex relative">
        <img
          src="src/assets/images/football_field2.jpg"
          alt="football stadium"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-12">
          <div className="text-white max-w-md">
            <h1 className="text-4xl font-bold mb-6">Join the Game ⚽</h1>
            <p className="text-lg text-gray-200">
              Create your account and start renting your premium football fields
              instantly.
            </p>
          </div>
        </div>
      </div>

      {/* Right Form Section */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-lg bg-white dark:bg-slate-800 shadow-xl rounded-2xl p-10">
          <div className="mb-6">
            <Link to="/" className="text-sm text-green-600 hover:underline">
              ← Back to Home
            </Link>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
            Create Your Account
          </h2>

          <RegistrationForm />
        </div>
      </div>
    </div>
  );
}
