import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import CategoryPage from './pages/CategoryPage';
import MonsterPage from './pages/MonsterPage';
import './index.css';

function App() {
  return (
    <Router>
      <div className="app-container">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/objets" element={<CategoryPage title="Objets" />} />
          <Route path="/panoplies" element={<CategoryPage title="Panoplies" />} />
          <Route path="/classes" element={<CategoryPage title="Classes" />} />
          <Route path="/quetes" element={<CategoryPage title="Quêtes" />} />
          <Route path="/succes" element={<CategoryPage title="Succès" />} />
          <Route path="/monstres" element={<CategoryPage title="Monstres" />} />
          <Route path="/monstre/:id" element={<MonsterPage />} />
          <Route path="/donjons" element={<CategoryPage title="Donjons" />} />
          <Route path="/recettes" element={<CategoryPage title="Recettes" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
