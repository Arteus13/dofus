import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import './MonsterPage.css';

const itemTypeNames = {
  1: "Amulette", 2: "Arc", 3: "Baguette", 4: "Bâton", 5: "Dague", 6: "Épée",
  7: "Marteau", 8: "Pelle", 9: "Anneau", 10: "Ceinture", 11: "Bottes",
  16: "Chapeau", 17: "Cape", 18: "Familier", 19: "Hache", 22: "Faux",
  24: "Objet vivant", 82: "Bouclier", 83: "Pierre d'âme", 84: "Objet d'élevage",
  90: "Compagnon", 121: "Montilier", 151: "Trophée", 169: "Costume",
  178: "Harnachement", 189: "Objet d'apparat"
};

const parseEffectText = (template, effect, monsterStats) => {
  if (!template) return "Effet inconnu";
  let text = template;

  if (effect.effectId === 1179) {
    const val = effect.value || effect.diceNum;
    const typeName = itemTypeNames[val] || `Type #${val}`;
    return `Compatible avec : ${typeName}`;
  }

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
  text = text.replace(/#4/g, effect.value);

  text = text.replace(/\{\{~.*?\}\}/g, '');
  text = text.replace(/\{.*?\}/g, '');

  return text;
};

import { parseDropCondition } from '../utils/criteriaParser';

const StatIcon = ({ name, type = 'ui', size = 26, fallbackText = '' }) => {
  const url = type === 'ui'
    ? `https://api.dofusdb.fr/img/ui/${name}.png`
    : `https://dofusdb.fr/icons/characteristics/${name}.png`;

  return (
    <img
      src={url}
      alt={fallbackText}
      style={{ width: `${size}px`, height: `${size}px`, objectFit: 'contain', verticalAlign: 'middle', marginRight: '8px' }}
      onError={(e) => { e.target.style.display = 'none'; }}
    />
  );
};

const effectIconMapping = {
  // PA / PM / PO
  111: 'pa', 120: 'pa', 168: 'pa',
  128: 'pm', 127: 'pm', 169: 'pm',
  117: 'po', 116: 'po',

  // Caractéristiques élémentaires
  118: 'terre', 157: 'terre',
  126: 'feu', 155: 'feu',
  123: 'eau', 152: 'eau',
  119: 'air', 154: 'air',
  125: 'pv', 153: 'pv',
  124: 'sagesse', 156: 'sagesse',
  174: 'initiative', 175: 'initiative',
  176: 'pp', 177: 'pp',
  138: 'puissance',
  182: 'invocation',
  158: 'pod',

  // Dommages & Soins & Renvois
  112: 'dommages', 164: 'dommages', 121: 'dommages', 144: 'dommages',
  115: 'critique', 171: 'critique',
  108: 'soin', 178: 'soin', 179: 'soin',
  220: 'renvoi', 107: 'renvoi',
  225: 'piege', 226: 'piege',
  414: 'dmgPoussee',
  418: 'dmgCritique', 419: 'dmgCritique',
  1039: 'dmgMelee', 1040: 'dmgMelee',
  1041: 'dmgDistance', 1042: 'dmgDistance',
  1043: 'dmgArme', 1044: 'dmgArme',
  1045: 'dmgSort', 1046: 'dmgSort',

  // Dégâts élémentaires
  96: 'eau', 97: 'terre', 98: 'air', 99: 'feu', 100: 'neutre',

  // Esquive & Retrait & Fuite / Tacle
  160: 'esquivePA', 161: 'esquivePA',
  162: 'esquivePM', 163: 'esquivePM',
  410: 'retraitPA', 411: 'retraitPA',
  412: 'retraitPM', 413: 'retraitPM',
  415: 'tacle', 753: 'tacle', 754: 'tacle', 755: 'tacle',
  417: 'fuite', 752: 'fuite',

  // Résistances %
  210: 'resTerre', 211: 'resEau', 212: 'resAir', 213: 'resFeu', 214: 'resNeutre',
  // Résistances fixes
  240: 'resTerre', 241: 'resEau', 242: 'resAir', 243: 'resFeu', 244: 'resNeutre',
  416: 'resPoussee',
  420: 'resCrit', 421: 'resCrit',
  1047: 'resMelee', 1048: 'resMelee',
  1049: 'resDistance', 1050: 'resDistance',
  1051: 'resArme', 1052: 'resArme',
  1053: 'resSort', 1054: 'resSort'
};

const parseZoneShape = (zone) => {
  if (!zone || !zone.shape) return null;
  const radius = zone.param1 || 0;
  if (radius <= 0 && zone.shape === 80) return null; // Case ciblée

  const shapeChar = String.fromCharCode(zone.shape);
  switch (shapeChar) {
    case 'C': return radius > 0 ? `Cercle (${radius})` : 'Cercle';
    case 'X': return radius > 0 ? `Croix (${radius})` : 'Croix';
    case 'L': return radius > 0 ? `Ligne (${radius})` : 'Ligne';
    case 'T': return radius > 0 ? `Ligne T (${radius})` : 'Ligne T';
    case 'O': return radius > 0 ? `Anneau (${radius})` : 'Anneau';
    case 'Q': return radius > 0 ? `Croix sans centre (${radius})` : 'Croix vide';
    case 'G': return radius > 0 ? `Carré (${radius})` : 'Carré';
    case 'V': return radius > 0 ? `Cône (${radius})` : 'Cône';
    case 'W': return radius > 0 ? `Carré sans diago (${radius})` : 'Carré sans diago';
    case 'R': return radius > 0 ? `Rectangle (${radius})` : 'Rectangle';
    case 'D': return radius > 0 ? `Demi-cercle (${radius})` : 'Demi-cercle';
    default: return radius > 0 ? `Zone (${radius})` : null;
  }
};

const parseTargetMask = (mask) => {
  if (!mask) return null;
  const labels = [];
  if (mask.includes('e') || mask.includes('E')) labels.push("Ennemis");
  if (mask.includes('a') || mask.includes('A')) labels.push("Alliés");
  if (mask.includes('c') || mask.includes('C')) labels.push("Lanceur");
  if (mask.includes('i') || mask.includes('I')) labels.push("Invocations");
  if (labels.length === 0) return null;
  return labels.join(', ');
};

const formatSpellEffect = (template, effect, monsterStats) => {
  if (!template) return { text: "Effet inconnu", calcStr: null };
  let text = template;

  const baseDiceNum = effect.diceNum !== 0 ? effect.diceNum : effect.value;
  const baseDiceSide = effect.diceSide;

  let calculatedMin = baseDiceNum;
  let calculatedMax = baseDiceSide;
  let hasCalculation = false;

  if (monsterStats && baseDiceNum > 0) {
    let charac = 0;
    // Terre
    if ([97, 92, 1070].includes(effect.effectId)) {
      charac = monsterStats.strength || 0;
    }
    // Eau
    else if ([96, 91, 1068].includes(effect.effectId)) {
      charac = monsterStats.chance || 0;
    }
    // Air
    else if ([98, 93, 1067].includes(effect.effectId)) {
      charac = monsterStats.agility || 0;
    }
    // Feu
    else if ([99, 94, 1069].includes(effect.effectId)) {
      charac = monsterStats.intelligence || 0;
    }
    // Neutre
    else if ([100, 95, 1071].includes(effect.effectId)) {
      charac = monsterStats.strength || 0;
    }
    // Soin
    else if ([108, 1109].includes(effect.effectId)) {
      charac = monsterStats.intelligence || 0;
    }

    if (charac > 0) {
      hasCalculation = true;
      calculatedMin = Math.floor(baseDiceNum * (1 + charac / 100));
      if (baseDiceSide && baseDiceSide > 0 && baseDiceSide !== baseDiceNum) {
        calculatedMax = Math.floor(baseDiceSide * (1 + charac / 100));
      } else {
        calculatedMax = calculatedMin;
      }
    }
  }

  // Si pas de jet aléatoire (valeur fixe), on supprime le bloc conditionnel
  if (!baseDiceSide || baseDiceSide === 0 || baseDiceSide === baseDiceNum) {
    text = text.replace(/#1\{\{~1~2.*?\}\}#2/g, '#1');
  } else {
    text = text.replace(/\{\{~1~2(.*?)\}\}/g, '$1');
  }

  text = text.replace(/#1/g, baseDiceNum);
  text = text.replace(/#2/g, baseDiceSide || baseDiceNum);
  text = text.replace(/#3/g, effect.value);
  text = text.replace(/#4/g, effect.value);
  text = text.replace(/\{\{~.*?\}\}/g, '');
  text = text.replace(/\{.*?\}/g, '');

  let calcStr = null;
  if (hasCalculation) {
    if (calculatedMin === calculatedMax) {
      calcStr = `(${calculatedMin})`;
    } else {
      calcStr = `(${calculatedMin} à ${calculatedMax})`;
    }
  }

  return { text, calcStr };
};

const getEffectIcon = (effectId) => {
  const iconName = effectIconMapping[effectId];
  if (iconName) {
    return (
      <img
        src={`https://dofusdb.fr/icons/effects/${iconName}.png`}
        alt=""
        style={{ width: '18px', height: '18px', objectFit: 'contain', marginRight: '8px', flexShrink: 0 }}
      />
    );
  }
  // Ne pas ajouter d'icône générique si aucun logo officiel n'existe
  return null;
};

const formatDropRate = (drop, activeGrade) => {
  if (!drop) return '0%';
  const rawVal = drop[`percentDropForGrade${activeGrade}`] !== undefined
    ? drop[`percentDropForGrade${activeGrade}`]
    : (drop.percentDropForGrade1 !== undefined ? drop.percentDropForGrade1 : 0);

  const num = Number(rawVal);
  if (isNaN(num) || num === 0) return '0%';

  let str;
  if (num >= 0.01) {
    // Nettoie les artefacts de précision float (ex: 8.8000002 -> 8.8, 0.20000000298 -> 0.2)
    str = (Math.round(num * 100) / 100).toString();
  } else {
    // Pour les drops ultra rares (ex: 0.000025)
    str = parseFloat(num.toPrecision(4)).toString();
  }
  return `${str}%`;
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
    const tooltipWidth = 360;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Calcul horizontal : centré sur la case et maintenu dans l'écran
    let x = rect.left + (rect.width / 2) - (tooltipWidth / 2);
    if (x + tooltipWidth > viewportWidth - 20) {
      x = viewportWidth - tooltipWidth - 20;
    }
    if (x < 20) {
      x = 20;
    }

    // Calcul vertical : choisir le côté avec le plus d'espace sans se couper
    const spaceBelow = viewportHeight - rect.bottom;
    const spaceAbove = rect.top;

    let y = rect.bottom + 8;
    let isAbove = false;

    if (spaceBelow >= 300) {
      isAbove = false;
      y = rect.bottom + 8;
    } else if (spaceAbove >= 300) {
      isAbove = true;
      y = rect.top - 8;
    } else if (spaceAbove > spaceBelow) {
      isAbove = true;
      y = rect.top - 8;
    } else {
      isAbove = false;
      y = rect.bottom + 8;
    }

    setTooltipPos({ x, y, isAbove });
  };

  useEffect(() => {
    if (hoveredDrop && tooltipRef.current) {
      const tooltipRect = tooltipRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;

      if (tooltipRect.top < 10) {
        setTooltipPos(prev => ({
          ...prev,
          isAbove: false,
          y: Math.max(10, prev.y)
        }));
      } else if (tooltipRect.bottom > viewportHeight - 10) {
        setTooltipPos(prev => ({
          ...prev,
          y: Math.max(10, prev.y - (tooltipRect.bottom - (viewportHeight - 10)))
        }));
      }
    }
  }, [hoveredDrop]);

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
    if (!details?.spells || details.spells.length === 0) return;

    if (!activeSpell || !details.spells.includes(activeSpell)) {
      setActiveSpell(details.spells[0]);
    }

    details.spells.forEach(spellId => {
      if (!spellData[spellId]) {
        fetch(`https://api.dofusdb.fr/spells/${spellId}`)
          .then(r => r.json())
          .then(data => {
            setSpellData(prev => ({ ...prev, [spellId]: data }));
            if (data.spellLevels && data.spellLevels.length > 0) {
              data.spellLevels.forEach(lvlId => {
                if (!spellLevelData[lvlId]) {
                  fetch(`https://api.dofusdb.fr/spell-levels/${lvlId}`)
                    .then(r => r.json())
                    .then(levelData => {
                      setSpellLevelData(prev => ({ ...prev, [lvlId]: levelData }));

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
              });
            }
          }).catch(() => { });
      }
    });
  }, [details, spellData, spellLevelData, effectTemplates, activeSpell]);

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
              <div className="monster-title-row" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {details?.isBoss && (
                  <img
                    src="https://dofusdb.fr/icons/dungeon.png"
                    alt="Boss"
                    title="Boss de Donjon"
                    style={{ width: '26px', height: '26px', objectFit: 'contain' }}
                  />
                )}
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
                    <StatIcon name="tx_dodgeAP" type="char" size={26} fallbackText="🛡️" /> {(currentGradeData?.paDodge || 0) + Math.floor((currentGradeData?.wisdom || 0) / 10)} Esquive PA
                  </div>
                  <div className="stat-inline">
                    <StatIcon name="tx_dodgeMP" type="char" size={26} fallbackText="👟" /> {(currentGradeData?.pmDodge || 0) + Math.floor((currentGradeData?.wisdom || 0) / 10)} Esquive PM
                  </div>
                  <div className="stat-inline">
                    <StatIcon name="tx_attackAP" type="char" size={26} fallbackText="🛡️" /> {Math.floor((currentGradeData?.wisdom || 0) / 10)} Retrait PA
                  </div>
                  <div className="stat-inline">
                    <StatIcon name="tx_attackMP" type="char" size={26} fallbackText="👟" /> {Math.floor((currentGradeData?.wisdom || 0) / 10)} Retrait PM
                  </div>
                  <div className="stat-inline">
                    <StatIcon name="tx_return" type="char" size={26} fallbackText="⚔️" /> {currentGradeData?.reflect || 0} Renvoi de dégât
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
                        <td><img src="https://dofusdb.fr/icons/effects/initiative.png" alt="" style={{ width: '26px', height: '26px', objectFit: 'contain', verticalAlign: 'middle', marginRight: '8px' }} />Initiative</td>
                        <td>{(currentGradeData?.strength || 0) + (currentGradeData?.intelligence || 0) + (currentGradeData?.chance || 0) + (currentGradeData?.agility || 0)}</td>
                      </tr>
                      <tr>
                        <td><img src="https://dofusdb.fr/icons/effects/terre.png" alt="" style={{ width: '26px', height: '26px', objectFit: 'contain', verticalAlign: 'middle', marginRight: '8px' }} />Force</td>
                        <td>{currentGradeData?.strength || 0}</td>
                      </tr>
                      <tr>
                        <td><img src="https://dofusdb.fr/icons/effects/feu.png" alt="" style={{ width: '26px', height: '26px', objectFit: 'contain', verticalAlign: 'middle', marginRight: '8px' }} />Intelligence</td>
                        <td>{currentGradeData?.intelligence || 0}</td>
                      </tr>
                      <tr>
                        <td><img src="https://dofusdb.fr/icons/effects/eau.png" alt="" style={{ width: '26px', height: '26px', objectFit: 'contain', verticalAlign: 'middle', marginRight: '8px' }} />Chance</td>
                        <td>{currentGradeData?.chance || 0}</td>
                      </tr>
                      <tr>
                        <td><img src="https://dofusdb.fr/icons/effects/air.png" alt="" style={{ width: '26px', height: '26px', objectFit: 'contain', verticalAlign: 'middle', marginRight: '8px' }} />Agilité</td>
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
                        <td><StatIcon name="tx_neutral" type="char" size={26} fallbackText="Neutre" />Neutre</td>
                        <td>{currentGradeData?.neutralResistance || 0}%</td>
                      </tr>
                      <tr>
                        <td><StatIcon name="tx_strength" type="char" size={26} fallbackText="Terre" />Terre</td>
                        <td>{currentGradeData?.earthResistance || 0}%</td>
                      </tr>
                      <tr>
                        <td><StatIcon name="tx_intelligence" type="char" size={26} fallbackText="Feu" />Feu</td>
                        <td>{currentGradeData?.fireResistance || 0}%</td>
                      </tr>
                      <tr>
                        <td><StatIcon name="tx_chance" type="char" size={26} fallbackText="Eau" />Eau</td>
                        <td>{currentGradeData?.waterResistance || 0}%</td>
                      </tr>
                      <tr>
                        <td><StatIcon name="tx_agility" type="char" size={26} fallbackText="Air" />Air</td>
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
                      const spell = spellData[activeSpell];
                      const levelIndex = Math.min(activeGrade - 1, (spell.spellLevels?.length || 1) - 1);
                      const levelId = spell.spellLevels?.[Math.max(0, levelIndex)] || spell.spellLevels?.[0];
                      const levelInfo = spellLevelData[levelId];

                      return (
                        <>
                          <div className="spell-title-row">
                            <div className="spell-big-icon">
                              <img src={`https://api.dofusdb.fr/img/spells/sort_${spell.iconId}.png`} alt="" style={{ width: '100%' }} onError={(e) => e.target.style.display = 'none'} />
                            </div>
                            <div>
                              <div style={{ color: '#fff', fontSize: '20px', fontWeight: 'bold' }}>{spell.name?.fr}</div>
                              <div className="spell-info-text-detailed">
                                <div className="spell-stat-row">Coût <strong>{levelInfo?.apCost || '?'}</strong> <img src="https://dofusdb.fr/icons/effects/pa.png" alt="PA" style={{ width: '18px' }} /></div>
                                <div className="spell-stat-row">Portée <strong>{levelInfo?.minRange === levelInfo?.range ? (levelInfo?.range ?? '?') : `${levelInfo?.minRange || 0} - ${levelInfo?.range ?? '?'}`}</strong> <img src="https://dofusdb.fr/icons/effects/po.png" alt="PO" style={{ width: '18px' }} /></div>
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
                                    {getEffectIcon(eff.effectId) || <span style={{ color: '#e56b3d', marginRight: '8px' }}>⬅</span>}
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
                                    {getEffectIcon(eff.effectId) || <span style={{ color: '#e56b3d', marginRight: '8px' }}>⬅</span>}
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
              <div className="tooltip-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
                <div style={{ flex: 1, paddingRight: '12px' }}>
                  <div className="tooltip-title" style={{ fontSize: '18px', fontWeight: 'bold', color: '#fff', marginBottom: '4px' }}>{itemData[hoveredDrop.objectId]?.name?.fr || 'Chargement...'}</div>
                  <div className="tooltip-level" style={{ fontSize: '14px', color: '#94a3b8' }}>Niveau {itemData[hoveredDrop.objectId]?.level || '?'}</div>
                </div>
                <div className="tooltip-icon" style={{ flexShrink: 0 }}>
                  {itemData[hoveredDrop.objectId]?.img && <img src={itemData[hoveredDrop.objectId].img} alt="item" style={{ width: '64px', height: '64px', objectFit: 'contain', backgroundColor: '#1e293b', borderRadius: '8px', padding: '4px', border: '1px solid #334155' }} />}
                </div>
              </div>

              {(() => {
                const allEffects = itemData[hoveredDrop.objectId]?.possibleEffects || [];
                const damageEffectIds = [85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 105, 106, 108];
                const damageEffects = allEffects.filter(eff => damageEffectIds.includes(eff.effectId));
                const statEffects = allEffects.filter(eff => !damageEffectIds.includes(eff.effectId));

                return (
                  <>
                    {damageEffects.length > 0 && (
                      <div className="tooltip-effects" style={{ borderTop: '1px solid #334155', paddingTop: '10px', marginBottom: '10px' }}>
                        <div className="tooltip-subtitle" style={{ fontWeight: 600, marginBottom: '6px', fontSize: '14px', color: '#fff' }}>Dommages</div>
                        {damageEffects.map((eff, i) => (
                          <div key={i} className="tooltip-effect-row" style={{ display: 'flex', alignItems: 'center', marginBottom: '4px', color: '#f8fafc', fontSize: '13.5px' }}>
                            {getEffectIcon(eff.effectId)}
                            {effectTemplates[eff.effectId] ? parseEffectText(effectTemplates[eff.effectId], eff) : <span style={{ fontStyle: 'italic', color: '#777' }}>Chargement...</span>}
                          </div>
                        ))}
                      </div>
                    )}

                    {statEffects.length > 0 && (
                      <div className="tooltip-effects" style={{ borderTop: '1px solid #334155', paddingTop: '10px', marginBottom: '10px' }}>
                        <div className="tooltip-subtitle" style={{ fontWeight: 600, marginBottom: '6px', fontSize: '14px', color: '#fff' }}>Effets</div>
                        {statEffects.map((eff, i) => (
                          <div key={i} className="tooltip-effect-row" style={{ display: 'flex', alignItems: 'center', marginBottom: '4px', color: '#cbd5e1', fontSize: '13.5px' }}>
                            {getEffectIcon(eff.effectId)}
                            {effectTemplates[eff.effectId] ? parseEffectText(effectTemplates[eff.effectId], eff) : <span style={{ fontStyle: 'italic', color: '#777' }}>Chargement...</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}

              <div className="tooltip-info-block" style={{ borderTop: '1px solid #334155', paddingTop: '12px', marginBottom: '12px' }}>
                {itemData[hoveredDrop.objectId]?.type?.name?.fr && (
                  <div className="tooltip-row" style={{ fontSize: '14px', marginBottom: '4px' }}>
                    <span>Catégorie</span>
                    <strong>{itemData[hoveredDrop.objectId].type.name.fr}</strong>
                  </div>
                )}
                {itemData[hoveredDrop.objectId]?.itemSetId > 0 && (
                  <div className="tooltip-row" style={{ color: '#a3e635', fontSize: '14px', marginBottom: '4px' }}>
                    <span>Panoplie</span>
                    <strong>{itemSetNames[itemData[hoveredDrop.objectId].itemSetId] || 'Chargement...'}</strong>
                  </div>
                )}
                <div className="tooltip-row" style={{ marginBottom: '4px', fontSize: '14px' }}>
                  <span>Poids</span>
                  <strong>{itemData[hoveredDrop.objectId]?.realWeight || 0} pod</strong>
                </div>
                <div className="tooltip-row" style={{ marginBottom: '4px', fontSize: '14px' }}>
                  <span>Obtention</span>
                  <strong>{formatDropRate(hoveredDrop, activeGrade)}</strong>
                </div>
                {hoveredDrop.dropLimit > 0 && (
                  <div className="tooltip-row" style={{ color: '#cbd5e1', fontSize: '14px' }}>
                    <span>Limite de drop par monstre</span>
                    <strong>{hoveredDrop.dropLimit}</strong>
                  </div>
                )}
              </div>

              {hoveredDrop.hasCriterions && (
                <div className="tooltip-conditions" style={{ marginTop: '14px', marginBottom: '14px' }}>
                  <div className="tooltip-conditions-title" style={{ fontWeight: 600, marginBottom: '6px', fontSize: '14px', color: '#a3e635' }}>Conditions de drop</div>
                  <div className="tooltip-condition-item" style={{ fontSize: '13.5px', color: '#cbd5e1' }}>{parseDropCondition(hoveredDrop.criterions)}</div>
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
