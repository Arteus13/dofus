import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const getApiEndpoint = (title, search, showArchmonsters) => {
  let endpoint = "";
  switch (title) {
    case 'Objets': endpoint = 'items'; break;
    case 'Panoplies': endpoint = 'item-sets'; break;
    case 'Classes': endpoint = 'breeds'; break;
    case 'Quêtes': endpoint = 'quests'; break;
    case 'Succès': endpoint = 'achievements'; break;
    case 'Monstres': endpoint = 'monsters'; break;
    case 'Donjons': endpoint = 'dungeons'; break;
    case 'Recettes': endpoint = 'recipes'; break;
    default: endpoint = 'items';
  }

  let url = `https://api.dofusdb.fr/${endpoint}?$limit=50`;

  if (search) {
    // Utilisation de $regex avec le flag (?i) pour une recherche insensible à la casse très performante
    url += `&name.fr[$regex]=%28%3Fi%29${encodeURIComponent(search)}`;
  }

  if (title === 'Monstres' && showArchmonsters) {
    url += `&isMiniBoss=true`;
  }

  return url;
};

const CategoryPage = ({ title }) => {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showArchmonsters, setShowArchmonsters] = useState(false);
  const debounceTimer = useRef(null);

  const fetchData = (query, archi) => {
    setLoading(true);
    setError(null);

    const apiUrl = getApiEndpoint(title, query, archi);

    fetch(apiUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error('Erreur réseau');
        }
        return response.json();
      })
      .then((jsonData) => {
        // DofusDB returns data inside a 'data' array for list endpoints
        if (jsonData.data) {
          setData(jsonData.data);
        } else if (Array.isArray(jsonData)) {
          setData(jsonData);
        } else {
          setData([]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Fetch error:", err);
        setError("Impossible de joindre l'API DofusDB.");
        setLoading(false);
      });
  };

  useEffect(() => {
    // Initial load and when title changes
    setSearchQuery('');
    setShowArchmonsters(false);
    fetchData('', false);
  }, [title]);

  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    
    // We don't want to refetch immediately on the first render because the first useEffect handles it.
    // We only want to refetch on searchQuery or showArchmonsters changes if it's not the initial mount.
    // However, to keep it simple, we just debounce the fetch.
    debounceTimer.current = setTimeout(() => {
      fetchData(searchQuery, showArchmonsters);
    }, 400);

    return () => clearTimeout(debounceTimer.current);
  }, [searchQuery, showArchmonsters]); // Fetch triggers on search change

  return (
    <div className="main-content">
      <main className="center-content" style={{ width: '100%', flex: '1' }}>
        <div className="box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 className="section-title" style={{ margin: 0 }}>{title}</h2>
            <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
              {title === 'Monstres' && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fff', cursor: 'pointer' }}>
                  <input 
                    type="checkbox" 
                    checked={showArchmonsters}
                    onChange={(e) => setShowArchmonsters(e.target.checked)}
                    style={{ cursor: 'pointer' }}
                  />
                  Archimonstres
                </label>
              )}
              <input 
                type="text" 
                placeholder={`Rechercher un ${title.toLowerCase().slice(0, -1)}...`} 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  padding: '8px 12px', borderRadius: '4px', border: '1px solid #444',
                  backgroundColor: '#222', color: '#fff', width: '250px'
                }}
              />
            </div>
          </div>
          
          {loading && <div className="loading-spinner"></div>}
          
          {error && (
            <div style={{ color: '#ef4444', marginBottom: '20px' }}>
              <strong>Erreur :</strong> {error}
            </div>
          )}

          {!loading && !error && data.length === 0 && (
            <p>Aucun résultat trouvé pour "{searchQuery}".</p>
          )}

          {!loading && !error && data.length > 0 && (
            <div className="category-grid" style={{ marginTop: '20px' }}>
              {data.map((item, index) => {
                const itemId = item.id || index;
                const itemName = item.name?.fr || `Élément n°${itemId}`;
                const itemImg = item.img || null;
                
                // Try to get level (DofusDB structure depends on endpoint)
                let itemLevel = item.level;
                if (!itemLevel && item.grades && item.grades.length > 0) {
                    itemLevel = item.grades[0].level;
                }

                return (
                  <div 
                    key={itemId} 
                    className="grid-card"
                    onClick={() => {
                      if (title === 'Monstres') {
                        navigate(`/monstre/${itemId}`);
                      }
                    }}
                    style={{ cursor: title === 'Monstres' ? 'pointer' : 'default' }}
                  >
                    <div className="grid-card-icon" style={{ position: 'relative' }}>
                      {itemImg && (
                        <img src={itemImg} alt={itemName} />
                      )}
                      {item.isBoss && (
                        <img
                          src="https://dofusdb.fr/icons/dungeon.png"
                          alt="Boss"
                          title="Boss de Donjon"
                          style={{
                            position: 'absolute',
                            bottom: '4px',
                            right: '4px',
                            width: '20px',
                            height: '20px',
                            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.9))'
                          }}
                        />
                      )}
                      {!item.isBoss && item.isMiniBoss && (
                        <img
                          src="https://dofusdb.fr/icons/archmonster.png"
                          alt="Archimonstre"
                          title="Archimonstre"
                          style={{
                            position: 'absolute',
                            bottom: '4px',
                            right: '4px',
                            width: '20px',
                            height: '20px',
                            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.9))'
                          }}
                        />
                      )}
                    </div>
                    <div className="grid-card-info">
                      <div className="grid-card-name">{itemName}</div>
                      <small>
                        {itemLevel ? `Niveau ${itemLevel}` : '?'}
                      </small>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default CategoryPage;
