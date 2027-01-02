import { lazy, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./index.css";
import HostPage from "./pages/HostPage";
import DevMockPage from "./pages/DevMockPage";
import DevControllerPage from "./pages/DevControllerPage";
import ControllerPage from "./pages/ControllerPage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/host" element={<HostPage />} />
        <Route path="/play" element={<ControllerPage />} />
        {import.meta.env.DEV && <Route path="/dev/mock" element={<DevMockPage />} />}
        {import.meta.env.DEV && <Route path="/dev/controller" element={<DevControllerPage />} />}
        {import.meta.env.DEV && (
          <Route path="/dev/results" Component={lazy(() => import("./pages/DevResultsPage"))} />
        )}
	<Route path="*" element={<Navigate to="/host" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
