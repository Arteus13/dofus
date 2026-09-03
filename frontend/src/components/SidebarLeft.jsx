const SidebarLeft = () => {
  return (
    <aside className="sidebar left-sidebar">
      <div className="box">
        <h3 className="section-title">En Vedette</h3>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          <li className="item-card">
            <div className="item-icon" style={{ backgroundColor: '#ffcccc' }}></div>
            <div>
              <div className="item-name">Dofus Émeraude</div>
              <small>Niv. 6</small>
            </div>
          </li>
          <li className="item-card">
            <div className="item-icon" style={{ backgroundColor: '#ccffcc' }}></div>
            <div>
              <div className="item-name">Coiffe du Bouftou</div>
              <small>Niv. 10</small>
            </div>
          </li>
          <li className="item-card">
            <div className="item-icon" style={{ backgroundColor: '#ccccff' }}></div>
            <div>
              <div className="item-name">Gelano</div>
              <small>Niv. 60</small>
            </div>
          </li>
        </ul>
      </div>

      <div className="box">
        <h3 className="section-title">Top Joueurs</h3>
        <p>Intégration BDD à venir...</p>
      </div>
    </aside>
  );
};

export default SidebarLeft;
