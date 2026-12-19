import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./index.css";
import HostPage from "./pages/HostPage";
import DevMockPage from "./pages/DevMockPage";

const DevControllerPage = import.meta.env.DEV
  ? lazy(() => import("./pages/DevControllerPage"))
  : null;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/host" element={<HostPage />} />
        <Route path="/play" element={<p className="p-8">Controller coming soon</p>} />
        {import.meta.env.DEV && <Route path="/dev/mock" element={<DevMockPage />} />}
        {DevControllerPage && (
          <Route
            path="/dev/controller"
            element={
              <Suspense fallback={null}>
                <DevControllerPage />
              </Suspense>
            }
          />
        )}
        <Route path="*" element={<Navigate to="/host" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
