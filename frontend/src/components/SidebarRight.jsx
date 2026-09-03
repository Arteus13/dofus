const SidebarRight = () => {
  return (
    <aside className="sidebar right-sidebar">
      <div className="box">
        <h3 className="section-title">Actualités</h3>
        <p>
          Bienvenue sur la nouvelle version de Dofus DB ! Le site est actuellement en développement. 
          Bientôt, vous pourrez consulter l'ensemble des objets et monstres du jeu.
        </p>
        <button className="btn" style={{ marginTop: '10px', width: '100%' }}>Lire plus</button>
      </div>

      <div className="box">
        <h3 className="section-title">Statistiques</h3>
        <ul>
          <li><strong>Objets:</strong> 12,345</li>
          <li><strong>Monstres:</strong> 1,234</li>
          <li><strong>Membres:</strong> 567</li>
        </ul>
      </div>
    </aside>
  );
};

export default SidebarRight;
