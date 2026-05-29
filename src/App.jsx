import { Routes, Route } from 'react-router-dom';
import { DataProvider } from './context/DataContext';
import { RawSectionProvider } from './context/RawSectionContext';
import Layout from './Layout';
import TreePage from './pages/TreePage';
import DataPage from './pages/DataPage';
import UboPage from './pages/UboPage';

export default function App() {
  return (
    <DataProvider>
      <RawSectionProvider>
        <Layout>
          <Routes>
            <Route path="/"     element={<TreePage />} />
            <Route path="/data" element={<DataPage />} />
            <Route path="/AsiaVerifyV2-ubo" element={<UboPage />} />
          </Routes>
        </Layout>
      </RawSectionProvider>
    </DataProvider>
  );
}
