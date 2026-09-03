import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import './MonsterPage.css';

const parseEffectText = (template, effect, monsterStats) => {
  if (!template) return "Effet inconnu";
  let text = template;

  let diceNum = effect.diceNum !== 0 ? effect.diceNum : effect.value;
  let diceSide = effect.diceSide;

  if (monsterStats) {
    let charac = 0;
    let flatDamages = 0;

    if (effect.effectId === 96 || effect.effectId === 92) { // Terre
      charac = monsterStats.strength || 0;
      flatDamages = (monsterStats.bonusCharacteristics?.bonusEarthDamage || 0);
    }
    if (effect.effectId === 97 || effect.effectId === 91) { // Eau
      charac = monsterStats.chance || 0;
      flatDamages = (monsterStats.bonusCharacteristics?.bonusWaterDamage || 0);
    }
    if (effect.effectId === 98 || effect.effectId === 93) { // Air
      charac = monsterStats.agility || 0;
      flatDamages = (monsterStats.bonusCharacteristics?.bonusAirDamage || 0);
    }
    if (effect.effectId === 99 || effect.effectId === 94) { // Feu
      charac = monsterStats.intelligence || 0;
      flatDamages = (monsterStats.bonusCharacteristics?.bonusFireDamage || 0);
    }
    if (effect.effectId === 100 || effect.effectId === 95) { // Neutre
      charac = monsterStats.strength || 0;
      flatDamages = (monsterStats.bonusCharacteristics?.bonusEarthDamage || 0);
    }

    if (charac !== 0 || flatDamages !== 0) {
      if (diceNum) diceNum = Math.floor(diceNum * (1 + charac / 100)) + flatDamages;
      if (diceSide) diceSide = Math.floor(diceSide * (1 + charac / 100)) + flatDamages;
    }
  }

  if (!diceSide || diceSide === 0 || diceSide === diceNum) {
    // Si pas de jet aléatoire (valeur fixe), on supprime le bloc conditionnel et le #2
    text = text.replace(/#1\{\{~1~2.*?\}\}#2/g, '#1');
  } else {
    // Si c'est un jet (ex: 1 à 2), on garde le séparateur (ex: " à ")
    text = text.replace(/\{\{~1~2(.*?)\}\}/g, '$1');
  }

  text = text.replace(/#1/g, diceNum);
  text = text.replace(/#2/g, diceSide);
  text = text.replace(/#3/g, effect.value);

  text = text.replace(/\{\{~.*?\}\}/g, '');
  text = text.replace(/\{.*?\}/g, '');

  return text;
};

import { parseDropCondition } from '../utils/criteriaParser';



const StatIcon = ({ name, type = 'ui', fallbackText = '' }) => {
  const url = type === 'ui'
    ? `https://api.dofusdb.fr/img/ui/${name}.png`
    : `https://dofusdb.fr/icons/characteristics/${name}.png`;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center' }}>
      <img
        src={url}
        alt={fallbackText}
        style={{ width: '24px', marginRight: '6px' }}
        onError={(e) => { e.target.style.display = 'none'; if (e.target.nextSibling) e.target.nextSibling.style.display = 'inline-block'; }}
      />
      <span style={{ display: 'none', marginRight: '6px' }}>{fallbackText}</span>
    </div>
  );
};

const getEffectIcon = (effectId) => {
  if (effectId === 111 || effectId === 120 || effectId === 168) return <img src="https://dofusdb.fr/img/icon_pa.00523dc1.png" alt="PA" style={{width: '16px', objectFit: 'contain', marginRight: '8px'}} />;
  if (effectId === 128 || effectId === 127 || effectId === 169) return <img src="https://dofusdb.fr/img/icon_pm.115e7be0.png" alt="PM" style={{width: '16px', objectFit: 'contain', marginRight: '8px'}} />;

  const effectNameMap = {
    117: 'po', 116: 'po',
    118: 'terre', 157: 'terre',
    126: 'feu', 155: 'feu',
    123: 'eau', 152: 'eau',
    119: 'air', 154: 'air',
    125: 'pv', 153: 'pv',
    112: 'dommages', 164: 'dommages',
    115: 'critique', 171: 'critique',
    124: 'sagesse', 156: 'sagesse',
    174: 'initiative', 175: 'initiative',
    108: 'soin',
    138: 'puissance'
  };

  if (effectNameMap[effectId]) {
    return <img src={`https://dofusdb.fr/icons/effects/${effectNameMap[effectId]}.png`} alt="" style={{width: '16px', height: '16px', objectFit: 'contain', marginRight: '8px'}} />;
  }

  if (effectId === 158) return <span style={{ marginRight: '8px', fontSize: '14px' }}>⚖️</span>;

  return <span style={{ color: '#38bdf8', marginRight: '8px', fontSize: '14px' }}>★</span>;
};

const MonsterPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const tooltipRef = useRef(null);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeGrade, setActiveGrade] = useState(1);
  const [activeSpell, setActiveSpell] = useState(null);

  // States pour API
  const [itemData, setItemData] = useState({});
  const [spellData, setSpellData] = useState({});
  const [spellLevelData, setSpellLevelData] = useState({});
  const [effectTemplates, setEffectTemplates] = useState({});
  const [subareaNames, setSubareaNames] = useState([]);
  const [dungeonNames, setDungeonNames] = useState([]);
  const [archiName, setArchiName] = useState("");
  const [itemSetNames, setItemSetNames] = useState({});

  const [familyText, setFamilyText] = useState("Catégorie Inconnue");

  const [hoveredDrop, setHoveredDrop] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0, isAbove: false });
  const tooltipTimeoutRef = useRef(null);

  const positionTooltip = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    let x = rect.left;
    let y = rect.bottom + 5;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const tooltipWidth = 320;

    if (x + tooltipWidth > viewportWidth) {
      x = viewportWidth - tooltipWidth - 10;
    }

    let isAbove = false;
    if (viewportHeight - y < 250 && rect.top > 250) {
      isAbove = true;
      y = rect.top - 5;
    }

    setTooltipPos({ x, y, isAbove });
  };

  const handleMouseEnterDrop = (e, drop) => {
    if (tooltipTimeoutRef.current) {
      clearTimeout(tooltipTimeoutRef.current);
    }
    positionTooltip(e);
    setHoveredDrop(drop);
  };

  const handleMouseLeaveDrop = () => {
    tooltipTimeoutRef.current = setTimeout(() => {
      setHoveredDrop(null);
    }, 200);
  };

  useEffect(() => {
    setLoading(true);
    setSpellData({});
    setSpellLevelData({});
    setEffectTemplates({});
    setSubareaNames([]);
    setDungeonNames([]);
    setArchiName("");
    setItemData({});
    setItemSetNames({});
    setActiveGrade(1);
    setHoveredDrop(null);

    fetch(`https://api.dofusdb.fr/monsters/${id}`)
      .then(r => r.json())
      .then(data => {
        if (data.error || !data.id) {
          setError(data.error || "Monstre introuvable.");
        } else {
          setDetails(data);
          if (data.spells && data.spells.length > 0) {
            setActiveSpell(data.spells[0]);
          }
        }
        setLoading(false);
      })
      .catch(err => {
        setError("Impossible de charger le monstre depuis DofusDB.");
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    if (!details) return;

    if (details.drops) {
      details.drops.forEach(drop => {
        if (!itemData[drop.objectId]) {
          fetch(`https://api.dofusdb.fr/items/${drop.objectId}`)
            .then(r => r.json())
            .then(data => {
              setItemData(prev => ({ ...prev, [drop.objectId]: data }));
              if (data.itemSetId && data.itemSetId > 0) {
                fetch(`https://api.dofusdb.fr/item-sets/${data.itemSetId}`)
                  .then(r => r.json())
                  .then(setData => setItemSetNames(prev => ({ ...prev, [data.itemSetId]: setData.name?.fr })))
                  .catch(() => { });
              }
              // Fetch item effects for tooltip
              if (data.possibleEffects) {
                data.possibleEffects.forEach(eff => {
                  if (!effectTemplates[eff.effectId]) {
                    fetch(`https://api.dofusdb.fr/effects/${eff.effectId}`)
                      .then(r => r.json())
                      .then(effData => {
                        setEffectTemplates(prev => ({ ...prev, [eff.effectId]: effData.description?.fr }));
                      }).catch(() => { });
                  }
                });
              }
            })
            .catch(() => { });
        }
      });
    }

    if (details.subareas && subareaNames.length === 0 && dungeonNames.length === 0) {
      Promise.all(details.subareas.map(sid =>
        fetch(`https://api.dofusdb.fr/subareas/${sid}`).then(r => r.json())
      )).then(results => {
        const zones = results.filter(r => !r.dungeonId || r.dungeonId <= 0).map(r => r.name?.fr || `Zone ${r.id}`);
        const dungeons = results.filter(r => r.dungeonId > 0).map(r => r.name?.fr || `Zone ${r.id}`);
        setSubareaNames(zones);
        setDungeonNames(dungeons);
      }).catch(() => { });
    }

    if (details.correspondingMiniBossId && details.correspondingMiniBossId !== 0 && !archiName) {
      fetch(`https://api.dofusdb.fr/monsters/${details.correspondingMiniBossId}`)
        .then(r => r.json())
        .then(data => setArchiName(data.name?.fr || "Archi inconnu"))
        .catch(() => { });
    }

    if (details.race && familyText === "Catégorie Inconnue") {
      fetch(`https://api.dofusdb.fr/monster-races/${details.race}`)
        .then(r => r.json())
        .then(raceData => {
          const rName = raceData.name?.fr;
          if (raceData.superRaceId) {
            fetch(`https://api.dofusdb.fr/monster-super-races/${raceData.superRaceId}`)
              .then(r2 => r2.json())
              .then(superData => {
                setFamilyText(`${superData.name?.fr} - ${rName}`);
              }).catch(() => setFamilyText(rName));
          } else {
            setFamilyText(rName);
          }
        }).catch(() => { });
    }
  }, [details]);

  useEffect(() => {
    if (!details?.spells) return;

    details.spells.forEach(spellId => {
      if (!spellData[spellId]) {
        fetch(`https://api.dofusdb.fr/spells/${spellId}`)
          .then(r => r.json())
          .then(data => {
            setSpellData(prev => ({ ...prev, [spellId]: data }));
            if (data.spellLevels && data.spellLevels.length > 0) {
              const levelId = data.spellLevels[0];
              if (!spellLevelData[levelId]) {
                fetch(`https://api.dofusdb.fr/spell-levels/${levelId}`)
                  .then(r => r.json())
                  .then(levelData => {
                    setSpellLevelData(prev => ({ ...prev, [levelId]: levelData }));

                    const fetchEffs = (effectsList) => {
                      effectsList?.forEach(eff => {
                        if (!effectTemplates[eff.effectId]) {
                          fetch(`https://api.dofusdb.fr/effects/${eff.effectId}`)
                            .then(r => r.json())
                            .then(effData => {
                              setEffectTemplates(prev => ({ ...prev, [eff.effectId]: effData.description?.fr }));
                            }).catch(() => { });
                        }
                      });
                    };
                    fetchEffs(levelData.effects);
                    fetchEffs(levelData.criticalEffect);

                  }).catch(() => { });
              }
            }
          }).catch(() => { });
      }
    });
  }, [details, spellData, spellLevelData, effectTemplates]);

  if (loading) return <div className="page-container loading"></div>;
  if (error) return <div className="page-container error">{error}</div>;
  if (!details) return <div className="main-content"><main className="center-content">Données insuffisantes.</main></div>;

  const name = details.name?.fr || `Monstre ${id}`;
  const imgUrl = details.img;

  const maxGrade = details.grades?.length || 1;
  const currentGradeData = details.grades?.[activeGrade - 1];

  return (
    <div className="main-content">
      <main className="center-content monster-page" style={{ width: '100%', flex: '1' }}>
        <div className="page-controls">
          <button className="btn" onClick={() => navigate('/monstres')}>
            &larr; Retour aux Monstres
          </button>
        </div>

        <div className="monster-box box">
          {/* HEADER */}
          <div className="monster-header">
            <div className="monster-img-container">
              {imgUrl && <img src={imgUrl} alt={name} />}
            </div>

            <div className="monster-info-main">
              <div className="monster-title-row">
                <h2 className="monster-name">{name}</h2>
                <span className="monster-level">Niv. {currentGradeData?.level || '?'}</span>
              </div>

              <div className="monster-subtitle" style={{ marginBottom: '8px' }}>
                {familyText}
              </div>

              <div className="monster-zones" style={{ marginBottom: '4px' }}>
                {subareaNames.length > 0 ? subareaNames.join(', ') : (details?.subareas?.length > 0 ? '' : 'Aucune zone connue')}
              </div>

              {dungeonNames.length > 0 && (
                <div className="monster-zones" style={{ marginBottom: '4px', color: '#a3e635' }}>
                  Donjons : <strong>{dungeonNames.join(', ')}</strong>
                </div>
              )}

              {details?.isBoss && (
                <div className="monster-zones" style={{ marginBottom: '4px' }}>
                  Statut: <strong style={{ color: '#fff' }}>Boss de Donjon</strong>
                </div>
              )}

              {archiName && (
                <div
                  className="archi-row"
                  onClick={() => navigate(`/monstre/${details.correspondingMiniBossId}`)}
                  style={{ cursor: 'pointer', display: 'inline-block' }}
                >
                  <img src="https://dofusdb.fr/icons/archmonster.png" alt="Archi" className="archi-icon" onError={(e) => e.target.style.display = 'none'} />
                  {archiName}
                </div>
              )}
            </div>

            <div className="monster-header-right">
              {maxGrade > 1 && (
                <>
                  <div className="grades-title">Grades</div>
                  <div className="grades-selector">
                    {[...Array(maxGrade)].map((_, i) => (
                      <button
                        key={i}
                        className={`grade-btn ${activeGrade === i + 1 ? 'active' : ''}`}
                        onClick={() => setActiveGrade(i + 1)}
                      >
                        {i + 1} Niv. {details?.grades?.[i]?.level || '?'}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="drops-summary">
                <div className="drops-title">Butins</div>
                <div className="xp-text">{currentGradeData?.gradeXp || 0} XP</div>

                <div className="drops-grid">
                  {details?.drops?.map((drop, idx) => {
                    const itemInfo = itemData[drop.objectId];
                    return (
                      <div
                        key={idx}
                        className="drop-item-slot"
                        onMouseEnter={(e) => handleMouseEnterDrop(e, drop)}
                        onMouseLeave={handleMouseLeaveDrop}
                        style={{ border: drop.hasCriterions ? '2px solid #a3e635' : '1px solid #333', cursor: 'pointer' }}
                      >
                        {itemInfo?.img && <img src={itemInfo.img} alt="item" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* BODY */}
          <div className="monster-body">

            {/* STATS SECTION */}
            <div className="section-container">
              <div className="section-header">Caractéristiques</div>
              <div className="characteristics-content">
                <div className="stats-basic-grid">
                  {/* BIG UI STATS */}
                  <div className="main-stats-display" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', marginBottom: '25px', marginTop: '10px' }}>
                    <div className="stat-big-hp" style={{ position: 'relative', width: '85px', height: '85px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                      <img src="https://dofusdb.fr/img/icon_pv.1909d381.png" alt="" style={{ position: 'absolute', width: '100%', height: '100%', zIndex: 0 }} />
                      <img src="https://dofusdb.fr/img/icon_pv2.91ffbb40.png" alt="HP" style={{ position: 'absolute', width: '100%', height: '100%', zIndex: 1 }} />
                      <span style={{ position: 'relative', zIndex: 2, fontWeight: '900', fontSize: '24px', color: 'white', textShadow: '1px 1px 3px rgba(0,0,0,0.9), 0px 0px 2px rgba(0,0,0,1)' }}>
                        {currentGradeData?.lifePoints || 0}
                      </span>
                    </div>
                    <div className="stat-big-apmp" style={{ display: 'flex', gap: '20px' }}>
                      <div className="stat-big-item" style={{ position: 'relative', width: '65px', height: '65px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                        <img src="https://dofusdb.fr/img/icon_pa.00523dc1.png" alt="AP" style={{ position: 'absolute', width: '100%', height: '100%', zIndex: 1 }} />
                        <span style={{ position: 'relative', zIndex: 2, fontWeight: '900', fontSize: '20px', color: 'white', textShadow: '1px 1px 3px rgba(0,0,0,0.9), 0px 0px 2px rgba(0,0,0,1)' }}>
                          {currentGradeData?.actionPoints || 0}
                        </span>
                      </div>
                      <div className="stat-big-item" style={{ position: 'relative', width: '65px', height: '65px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                        <img src="https://dofusdb.fr/img/icon_pm.115e7be0.png" alt="MP" style={{ position: 'absolute', width: '100%', height: '100%', zIndex: 1 }} />
                        <span style={{ position: 'relative', zIndex: 2, fontWeight: '900', fontSize: '20px', color: 'white', textShadow: '1px 1px 3px rgba(0,0,0,0.9), 0px 0px 2px rgba(0,0,0,1)' }}>
                          {currentGradeData?.movementPoints || 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="stat-inline">
                    <StatIcon name="tx_dodgeAP" type="char" fallbackText="🛡️" /> {(currentGradeData?.paDodge || 0) + Math.floor((currentGradeData?.wisdom || 0) / 10)} Esquive PA
                  </div>
                  <div className="stat-inline">
                    <StatIcon name="tx_dodgeMP" type="char" fallbackText="👟" /> {(currentGradeData?.pmDodge || 0) + Math.floor((currentGradeData?.wisdom || 0) / 10)} Esquive PM
                  </div>
                  <div className="stat-inline">
                    <StatIcon name="tx_attackAP" type="char" fallbackText="🛡️" /> {Math.floor((currentGradeData?.wisdom || 0) / 10)} Retrait PA
                  </div>
                  <div className="stat-inline">
                    <StatIcon name="tx_attackMP" type="char" fallbackText="👟" /> {Math.floor((currentGradeData?.wisdom || 0) / 10)} Retrait PM
                  </div>
                  <div className="stat-inline">
                    <StatIcon name="tx_return" type="char" fallbackText="⚔️" /> {currentGradeData?.reflect || 0} Renvoi de dégât
                  </div>
                </div>

                <div className="stats-table-container">
                  <table className="stats-table">
                    <thead>
                      <tr>
                        <th>Caractéristiques d'Attaque</th>
                        <th>Valeur</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><img src="https://dofusdb.fr/icons/effects/initiative.png" alt="" style={{width: '24px', marginRight: '6px', verticalAlign: 'middle'}}/> Initiative</td>
                        <td>{(currentGradeData?.strength || 0) + (currentGradeData?.intelligence || 0) + (currentGradeData?.chance || 0) + (currentGradeData?.agility || 0)}</td>
                      </tr>
                      <tr>
                        <td><img src="https://dofusdb.fr/icons/effects/terre.png" alt="" style={{width: '24px', marginRight: '6px', verticalAlign: 'middle'}}/> Force</td>
                        <td>{currentGradeData?.strength || 0}</td>
                      </tr>
                      <tr>
                        <td><img src="https://dofusdb.fr/icons/effects/feu.png" alt="" style={{width: '24px', marginRight: '6px', verticalAlign: 'middle'}}/> Intelligence</td>
                        <td>{currentGradeData?.intelligence || 0}</td>
                      </tr>
                      <tr>
                        <td><img src="https://dofusdb.fr/icons/effects/eau.png" alt="" style={{width: '24px', marginRight: '6px', verticalAlign: 'middle'}}/> Chance</td>
                        <td>{currentGradeData?.chance || 0}</td>
                      </tr>
                      <tr>
                        <td><img src="https://dofusdb.fr/icons/effects/air.png" alt="" style={{width: '24px', marginRight: '6px', verticalAlign: 'middle'}}/> Agilité</td>
                        <td>{currentGradeData?.agility || 0}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="stats-table-container">
                  <table className="stats-table">
                    <thead>
                      <tr>
                        <th>Résistances</th>
                        <th>%</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><StatIcon name="tx_neutral" type="char" fallbackText="Neutre" /> Neutre</td>
                        <td>{currentGradeData?.neutralResistance || 0}%</td>
                      </tr>
                      <tr>
                        <td><StatIcon name="tx_strength" type="char" fallbackText="Terre" /> Terre</td>
                        <td>{currentGradeData?.earthResistance || 0}%</td>
                      </tr>
                      <tr>
                        <td><StatIcon name="tx_intelligence" type="char" fallbackText="Feu" /> Feu</td>
                        <td>{currentGradeData?.fireResistance || 0}%</td>
                      </tr>
                      <tr>
                        <td><StatIcon name="tx_chance" type="char" fallbackText="Eau" /> Eau</td>
                        <td>{currentGradeData?.waterResistance || 0}%</td>
                      </tr>
                      <tr>
                        <td><StatIcon name="tx_agility" type="char" fallbackText="Air" /> Air</td>
                        <td>{currentGradeData?.airResistance || 0}%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* SPELLS SECTION */}
            <div className="section-container">
              <div className="section-header">Sorts</div>
              <div className="spells-content">
                <div className="spells-tabs">
                  {details.spells?.map(spellId => {
                    const sData = spellData[spellId];
                    return (
                      <button
                        key={spellId}
                        className={`spell-tab ${activeSpell === spellId ? 'active' : ''}`}
                        onClick={() => setActiveSpell(spellId)}
                      >
                        <div className="spell-tab-icon">
                          {sData && <img src={`https://api.dofusdb.fr/img/spells/sort_${sData.iconId}.png`} alt="" style={{ width: '100%' }} onError={(e) => e.target.style.display = 'none'} />}
                        </div>
                        {sData?.name?.fr || `Sort ${spellId}`}
                      </button>
                    )
                  })}
                </div>

                {activeSpell && spellData[activeSpell] && (
                  <div className="spell-details">
                    {(() => {
                      const levelId = spellData[activeSpell].spellLevels?.[0];
                      const levelInfo = spellLevelData[levelId];

                      return (
                        <>
                          <div className="spell-title-row">
                            <div className="spell-big-icon">
                              <img src={`https://api.dofusdb.fr/img/spells/sort_${spellData[activeSpell].iconId}.png`} alt="" style={{ width: '100%' }} onError={(e) => e.target.style.display = 'none'} />
                            </div>
                            <div>
                              <div style={{ color: '#fff', fontSize: '20px', fontWeight: 'bold' }}>{spellData[activeSpell].name?.fr}</div>
                              <div className="spell-info-text-detailed">
                                <div className="spell-stat-row">Coût <strong>{levelInfo?.apCost || '?'}</strong> <img src="https://dofusdb.fr/icons/effects/pa.png" alt="PA" style={{ width: '18px' }} /></div>
                                <div className="spell-stat-row">Portée <strong>{levelInfo?.minRange === levelInfo?.range ? levelInfo?.range : `${levelInfo?.minRange || 0} - ${levelInfo?.range || '?'}`}</strong> <img src="https://dofusdb.fr/icons/effects/po.png" alt="PO" style={{ width: '18px' }} /></div>
                                {levelInfo?.criticalHitProbability > 0 && (
                                  <div className="spell-stat-row">Critique <strong>{levelInfo.criticalHitProbability}%</strong> <span style={{ color: '#ef4444', fontWeight: 'bold', fontSize: '16px' }}>!</span></div>
                                )}
                                <div className="spell-stat-row">
                                  {levelInfo?.castInLine && <span className="cast-cond">Lancer en ligne</span>}
                                  {levelInfo?.castInDiagonal && <span className="cast-cond">Lancer en diagonale</span>}
                                  {!levelInfo?.castTestLos && <span className="cast-cond">Sans ligne de vue</span>}
                                </div>
                                {levelInfo?.maxCastPerTarget > 0 && (
                                  <div className="spell-stat-row">Limitation par tour par cible: <strong>{levelInfo.maxCastPerTarget}</strong></div>
                                )}
                                {levelInfo?.maxCastPerTurn > 0 && (
                                  <div className="spell-stat-row">Utilisations par tour: <strong>{levelInfo.maxCastPerTurn}</strong></div>
                                )}
                                {levelInfo?.minCastInterval > 0 && (
                                  <div className="spell-stat-row">
                                    <img src="https://dofusdb.fr/icons/turn.png" alt="Relance" style={{ width: '16px' }} /> Intervalle de relance global: <strong>{levelInfo.minCastInterval}</strong>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="spell-effects-grid">
                            <div className="spell-effects-column">
                              <div className="spell-effects-title">Effets</div>
                              <div className="spell-effects-list">
                                {levelInfo?.effects?.map((eff, i) => (
                                  <div key={i} className="spell-effect-row">
                                    <span style={{ color: '#e56b3d', marginRight: '8px' }}>⬅</span>
                                    {effectTemplates[eff.effectId]
                                      ? parseEffectText(effectTemplates[eff.effectId], eff, currentGradeData)
                                      : (eff.effectId === 118 ? null : `Effet ${eff.effectId}`)}
                                    {eff.duration > 0 && ` (${eff.duration} tour${eff.duration > 1 ? 's' : ''})`}
                                  </div>
                                ))}
                                {!levelInfo?.effects?.length && (
                                  <div className="spell-effect-row" style={{ fontStyle: 'italic', color: '#999', border: 'none', paddingLeft: 0 }}>Aucun effet spécifique...</div>
                                )}
                              </div>
                            </div>

                            <div className="spell-effects-column">
                              <div className="spell-effects-title">Effets critiques</div>
                              <div className="spell-effects-list">
                                {levelInfo?.criticalEffect?.map((eff, i) => (
                                  <div key={i} className="spell-effect-row">
                                    <span style={{ color: '#e56b3d', marginRight: '8px' }}>⬅</span>
                                    {effectTemplates[eff.effectId]
                                      ? parseEffectText(effectTemplates[eff.effectId], eff, currentGradeData)
                                      : (eff.effectId === 118 ? null : `Effet ${eff.effectId}`)}
                                    {eff.duration > 0 && ` (${eff.duration} tour${eff.duration > 1 ? 's' : ''})`}
                                  </div>
                                ))}
                                {!levelInfo?.criticalEffect?.length && (
                                  <div className="spell-effect-row" style={{ fontStyle: 'italic', color: '#999', border: 'none', paddingLeft: 0 }}>Aucun effet critique...</div>
                                )}
                              </div>
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>

        {/* TOOLTIP BUTIN */}
        <div
          ref={tooltipRef}
          className="dofus-tooltip"
          onMouseEnter={() => {
            if (tooltipTimeoutRef.current) clearTimeout(tooltipTimeoutRef.current);
          }}
          onMouseLeave={handleMouseLeaveDrop}
          style={{
            left: tooltipPos.x,
            top: tooltipPos.y,
            transform: tooltipPos.isAbove ? 'translateY(-100%)' : 'none',
            opacity: hoveredDrop ? 1 : 0,
            pointerEvents: hoveredDrop ? 'auto' : 'none',
            zIndex: 1000,
            boxShadow: '0 10px 25px rgba(0,0,0,0.8)',
            maxHeight: '60vh',
            overflowY: 'auto'
          }}
        >
          {hoveredDrop && (
            <>
              <div className="tooltip-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div style={{ flex: 1, paddingRight: '12px' }}>
                  <div className="tooltip-title" style={{ fontSize: '18px', fontWeight: 'bold', color: '#fff', marginBottom: '4px' }}>{itemData[hoveredDrop.objectId]?.name?.fr || 'Chargement...'}</div>
                  <div className="tooltip-level" style={{ fontSize: '14px', color: '#94a3b8' }}>Niveau {itemData[hoveredDrop.objectId]?.level || '?'}</div>

                  <div style={{ marginTop: '12px' }}>
                    <div className="tooltip-row" style={{ fontSize: '14px', marginBottom: '2px' }}>
                      <span>Catégorie</span>
                      <strong>{itemData[hoveredDrop.objectId]?.type?.name?.fr || '?'}</strong>
                    </div>
                    {itemData[hoveredDrop.objectId]?.itemSetId > 0 && (
                      <div className="tooltip-row" style={{ color: '#a3e635', fontSize: '14px' }}>
                        <span>Panoplie</span>
                        <strong>{itemSetNames[itemData[hoveredDrop.objectId].itemSetId] || 'Chargement...'}</strong>
                      </div>
                    )}
                  </div>
                </div>
                <div className="tooltip-icon" style={{ flexShrink: 0 }}>
                  {itemData[hoveredDrop.objectId]?.img && <img src={itemData[hoveredDrop.objectId].img} alt="item" style={{ width: '64px', height: '64px', objectFit: 'contain', backgroundColor: '#1e293b', borderRadius: '8px', padding: '4px', border: '1px solid #334155' }} />}
                </div>
              </div>

              {itemData[hoveredDrop.objectId]?.possibleEffects?.length > 0 && (
                <div className="tooltip-effects" style={{ borderTop: '1px solid #334155', paddingTop: '12px', marginBottom: '12px' }}>
                  <div className="tooltip-subtitle" style={{ fontWeight: 600, marginBottom: '8px', fontSize: '15px', color: '#fff' }}>Effets</div>
                  {itemData[hoveredDrop.objectId].possibleEffects.map((eff, i) => (
                    <div key={i} className="tooltip-effect-row" style={{ display: 'flex', alignItems: 'center', marginBottom: '4px', color: '#ddd' }}>
                      {getEffectIcon(eff.effectId)}
                      {effectTemplates[eff.effectId] ? parseEffectText(effectTemplates[eff.effectId], eff) : <span style={{ fontStyle: 'italic', color: '#777' }}>Chargement de l'effet...</span>}
                    </div>
                  ))}
                </div>
              )}

              <div className="tooltip-info-block" style={{ borderTop: '1px solid #334155', paddingTop: '12px', marginBottom: '12px' }}>
                <div className="tooltip-row" style={{ marginBottom: '4px', fontSize: '14px' }}>
                  <span>Poids</span>
                  <strong>{itemData[hoveredDrop.objectId]?.realWeight || 0} pod</strong>
                </div>
                <div className="tooltip-row" style={{ marginBottom: '4px', fontSize: '14px' }}>
                  <span>Obtention (Grade {activeGrade})</span>
                  <strong>{!isNaN(Number(hoveredDrop[`percentDropForGrade${activeGrade}`])) && hoveredDrop[`percentDropForGrade${activeGrade}`] !== undefined ? Number(hoveredDrop[`percentDropForGrade${activeGrade}`]).toFixed(2) : Number(hoveredDrop.percentDropForGrade1 || 0).toFixed(2)}%</strong>
                </div>
                {hoveredDrop.dropLimit > 0 && (
                  <div className="tooltip-row" style={{ color: '#cbd5e1', fontSize: '14px' }}>
                    <span>Limite de drop par monstre</span>
                    <strong>{hoveredDrop.dropLimit}</strong>
                  </div>
                )}
              </div>

              {hoveredDrop.hasCriterions && (
                <div className="tooltip-conditions" style={{ borderTop: '1px solid #334155', paddingTop: '12px', marginBottom: '12px' }}>
                  <div className="tooltip-conditions-title" style={{ fontWeight: 600, marginBottom: '8px', fontSize: '15px', color: '#fff' }}>Conditions de drop</div>
                  <div className="tooltip-condition-item" style={{ fontSize: '14px', color: '#cbd5e1' }}>{parseDropCondition(hoveredDrop.criterions)}</div>
                </div>
              )}

              {itemData[hoveredDrop.objectId]?.description?.fr && (
                <div className="tooltip-desc" style={{ borderTop: '1px solid #334155', paddingTop: '12px', fontStyle: 'italic', color: '#94a3b8', fontSize: '13px', lineHeight: '1.4' }}>
                  {itemData[hoveredDrop.objectId].description.fr}
                </div>
              )}
            </>
          )}
        </div>

      </main>
    </div>
  );
};

export default MonsterPage;
