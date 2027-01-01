import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { FiltersProvider } from './context/FiltersContext'
import AppLayout from './components/AppLayout'
import AssistantPage from './pages/AssistantPage'
import ExplorePage from './pages/ExplorePage'
import OverviewPage from './pages/OverviewPage'
import PredictPage from './pages/PredictPage'
import './App.css'

const CareerRoadmapPage = lazy(() => import('./pages/CareerRoadmapPage'))

function App() {
  return (
    <BrowserRouter>
      <FiltersProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/predict" element={<PredictPage />} />
            <Route
              path="/roadmap"
              element={(
                <Suspense fallback={<div className="request-state" role="status">Loading career roadmap…</div>}>
                  <CareerRoadmapPage />
                </Suspense>
              )}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </FiltersProvider>
    </BrowserRouter>
  )
}

export default App
