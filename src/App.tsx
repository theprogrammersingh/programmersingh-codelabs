import { BrowserRouter, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import CodelabPage from './pages/CodelabPage'
import HomePage from './pages/HomePage'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path=":id" element={<CodelabPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
