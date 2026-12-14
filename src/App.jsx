import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import ScrollController from './components/ScrollController';
import MetaPixelTracker from './components/MetaPixelTracker';
import Home from './pages/Home';
import Services from './pages/Services';
import Contact from './pages/Contact';
import OurWork from './pages/OurWork';
import Terms from './pages/Terms';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <div className="appLayout">
        <ScrollToTop />
        <ScrollController />
        <MetaPixelTracker />
        <Navbar />
        <main className="mainContent">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<Home />} />
            <Route path="/services" element={<Services />} />
            <Route path="/our-work" element={<OurWork />} />
            <Route path="/work" element={<OurWork />} />
            <Route path="/gallery" element={<OurWork />} />
            <Route path="/reviews" element={<Navigate to="/our-work#client-reviews" replace />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/terms-and-conditions" element={<Terms />} />
            <Route path="/terms-conditions" element={<Terms />} />
            <Route path="/termsandconditions" element={<Terms />} />
            <Route path="/terms-and-condition" element={<Terms />} />
            <Route path="/terms-condition" element={<Terms />} />
            <Route path="/termsandcondition" element={<Terms />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
