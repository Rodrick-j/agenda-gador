import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Calendario from './pages/Calendario';
import Documentos from './pages/Documentos';
import Contactos from './pages/Contactos';
import Asistente from './pages/Asistente';
import Configuracion from './pages/Configuracion';
import { seedSampleData } from './utils/storage';

// Seed demo data on first load
seedSampleData().catch(console.error);

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <div className="app-layout">
            <Sidebar />
            <div className="main-content">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/calendario" element={<Calendario />} />
                <Route path="/documentos" element={<Documentos />} />
                <Route path="/contactos" element={<Contactos />} />
                <Route path="/asistente" element={<Asistente />} />
                <Route path="/configuracion" element={<Configuracion />} />
              </Routes>
            </div>
          </div>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
};

export default App;
