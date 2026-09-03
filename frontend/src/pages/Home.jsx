import SidebarLeft from '../components/SidebarLeft';
import SidebarRight from '../components/SidebarRight';

const Home = () => {
  return (
    <div className="main-content">
      <SidebarLeft />
      
      <main className="center-content">
        <div className="box">
          <h2 className="section-title">Bienvenue sur votre Dofus DB</h2>
          <p>
            Ceci est la page d'accueil de votre base de données Dofus personnalisée.
            Utilisez le menu ci-dessus pour naviguer dans les différentes catégories.
          </p>
          <br/>
          <p>
            Vous pourrez bientôt brancher votre base de données personnelle pour afficher dynamiquement les informations ici.
          </p>
          
          <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '15px' }}>
            <div className="box" style={{ textAlign: 'center', padding: '15px' }}>
              <h3>Armes</h3>
              <p>1200+ épées, dagues...</p>
            </div>
            <div className="box" style={{ textAlign: 'center', padding: '15px' }}>
              <h3>Équipements</h3>
              <p>4000+ coiffes, capes...</p>
            </div>
            <div className="box" style={{ textAlign: 'center', padding: '15px' }}>
              <h3>Consommables</h3>
              <p>Pains, potions...</p>
            </div>
          </div>
        </div>
      </main>

      <SidebarRight />
    </div>
  );
};

export default Home;
