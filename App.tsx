import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './Layout'
import Home from './Home'
import ArchivePage from './Archive'
import RecordPage from './Record'
import DynamicPage from './DynamicPage'
import NotFound from './NotFound'
import AdminLogin from './Login'
import AdminLayout from './AdminLayout'
import { Overview, Stats, Backup, Settings, Account, Logs } from './Misc'
import { RecordForm, RecordsManager } from './Records'
import PagesAdmin from './PagesAdmin'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/archive" element={<ArchivePage />} />
        <Route path="/archive/:id" element={<RecordPage />} />
        <Route path="/p/:slug" element={<DynamicPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Overview />} />
        <Route path="records/new" element={<RecordForm />} />
        <Route path="records/:id/edit" element={<RecordForm />} />
        <Route path="records" element={<RecordsManager mode="manage" />} />
        <Route path="qr" element={<RecordsManager mode="qr" />} />
        <Route path="pages" element={<PagesAdmin />} />
        <Route path="stats" element={<Stats />} />
        <Route path="backup" element={<Backup />} />
        <Route path="settings" element={<Settings />} />
        <Route path="account" element={<Account />} />
        <Route path="logs" element={<Logs />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  )
}
