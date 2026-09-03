import { Link, useLocation } from 'react-router-dom';

const Navbar = () => {
  const location = useLocation();

  const navItems = [
    { name: 'Accueil', path: '/' },
    { name: 'Monstres', path: '/monstres' },
    { name: 'Classes', path: '/classes' },
    { name: 'Recettes', path: '/recettes' },
    { name: 'Objets', path: '/objets' },
    { name: 'Succès', path: '/succes' },
    { name: 'Donjons', path: '/donjons' },
    { name: 'Quêtes', path: '/quetes' },
    { name: 'Panoplies', path: '/panoplies' },
  ];

  return (
    <nav className="navbar">
      <div className="nav-links">
        {navItems.map((item) => (
          <Link
            key={item.name}
            to={item.path}
            className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
          >
            {item.name}
          </Link>
        ))}
      </div>
    </nav>
  );
};

export default Navbar;
