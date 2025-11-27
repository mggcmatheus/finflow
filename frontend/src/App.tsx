import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import RecurringItems from './pages/RecurringItems'
import Transactions from './pages/Transactions'
import Forecasts from './pages/Forecasts'

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/recurring-items" element={<RecurringItems />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/forecasts" element={<Forecasts />} />
        </Routes>
      </Layout>
    </Router>
  )
}

export default App

