import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./index.css";
import HostPage from "./pages/HostPage";
import DevMockPage from "./pages/DevMockPage";
import DevControllerPage from "./pages/DevControllerPage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/host" element={<HostPage />} />
        <Route path="/play" element={<p className="p-8">Controller coming soon</p>} />
        {import.meta.env.DEV && <Route path="/dev/mock" element={<DevMockPage />} />}
        {import.meta.env.DEV && <Route path="/dev/controller" element={<DevControllerPage />} />}
	<Route path="*" element={<Navigate to="/host" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
