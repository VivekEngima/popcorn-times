import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Upload, Home, Popcorn } from "lucide-react";

export default function Header() {
  const navigate = useNavigate();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-netflix-black border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-8 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 hover:opacity-80 transition"
          >
            <Popcorn className="w-8 h-8 text-netflix-red" fill="currentColor" />
            <h1 className="text-2xl font-bold text-netflix-red">
              PopcornTimes
            </h1>
          </Link>

          {/* Navigation */}
          <nav className="flex items-center gap-4">
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-2 px-4 py-2 hover:bg-netflix-gray rounded transition"
            >
              <Home className="w-5 h-5" />
              <span>Home</span>
            </button>
            <button
              onClick={() => navigate("/upload")}
              className="flex items-center gap-2 px-4 py-2 bg-netflix-red hover:bg-red-700 rounded transition"
            >
              <Upload className="w-5 h-5" />
              <span>Upload</span>
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
