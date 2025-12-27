import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import PlayerPage from "./pages/PlayerPage";
import UploadPage from "./pages/UploadPage";
import SeriesDetailPage from "./pages/SeriesDetailPage";

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/watch/:id" element={<PlayerPage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/series/:id" element={<SeriesDetailPage />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
