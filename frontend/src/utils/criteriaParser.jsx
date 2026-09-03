import React, { useState, useEffect } from 'react';

// Dictionnaire officiel des expressions et textes i18n d'Ankama pour Dofus
export const criteriaMapping = {
  // --- CARACTÉRISTIQUES ---
  "cs": { text: "Force", type: "stat" },
  "cv": { text: "Vitalité", type: "stat" },
  "ca": { text: "Agilité", type: "stat" },
  "ci": { text: "Intelligence", type: "stat" },
  "cw": { text: "Sagesse", type: "stat" },
  "cc": { text: "Chance", type: "stat" },
  "pg": { text: "Points de caractéristiques restants", type: "stat" },

  // --- COMBAT & STATS SECONDAIRES ---
  "cd": { text: "Prospection", type: "stat" },
  "ch": { text: "Points d'action (PA)", type: "stat" },
  "cm": { text: "Points de mouvement (PM)", type: "stat" },
  "cp": { text: "Points de Vie actuels", type: "stat" },
  "ct": { text: "Initiative", type: "stat" },
  "cu": { text: "Portée", type: "stat" },
  "cy": { text: "Invocations max.", type: "stat" },

  // --- COMPTE & ABONNEMENT ---
  "pl": { text: "Niveau du personnage", type: "stat" },
  "pr": {
    text: "Abonnement",
    type: "custom",
    custom: (op, val) => val === "1" ? "Être abonné" : "Ne pas être abonné"
  },
  "vs": { text: "Version du jeu", type: "stat" },

  // --- SERVEURS & ÉVÉNEMENTS (TEMPORIS, ETC.) ---
  "st": {
    text: "Type de serveur",
    type: "custom",
    custom: (op, val) => {
      if (val === "5" && (op === "!" || op === "!=")) return "Ne pas être sur un serveur de type Temporis";
      return `Être sur un serveur de type : %1`; // Sera remplacé dynamiquement par le nom du type si besoin
    }
  },
  "ss": {
    text: "Saison du serveur",
    type: "custom",
    custom: (op, val) => {
      if (val === "5" && (op === "!" || op === "!=")) return "Saison 5 pas active sur le serveur";
      return `Saison %1 active sur le serveur`;
    }
  },
  "sc": {
    text: "Saison du serveur",
    type: "custom",
    custom: (op, val) => {
      if (val === "5" && (op === "!" || op === "!=")) return "Saison 5 pas active sur le serveur";
      return `Saison %1 active sur le serveur`;
    }
  },
  "sg": { text: "Mois de l'année", type: "stat" },

  // --- MÉTIERS ---
  "pj": { text: "Niveau du métier %1", type: "job" },
  "cu": {
    text: "Arme de chasse",
    type: "custom",
    custom: () => "Avoir une arme de chasse équipée"
  },

  // --- QUÊTES, SUCCÈS & PROGRESSION ---
  "qa": { text: "Quête active : %1", type: "quest" },
  "qo": { text: "Objectif de quête", type: "quest-objective" },
  "qf": { text: "Quête terminée : %1", type: "quest" },
  "se": { text: "Succès déverrouillé : %1", type: "achievement" },
  "po": { text: "Posséder l'objet %1", type: "item" },
  "oa": { text: "Posséder l'objet %1", type: "item" },
  "oo": { text: "Avoir équipé l'objet %1", type: "item" },
  "oc": { text: "Nombre de fabrications de l'objet %1", type: "item" },

  // --- ALIGNEMENT & PVP ---
  "pa": { text: "Alignement (0: Neutre, 1: Bonta, 2: Brâkmar)", type: "stat" },
  "pv": { text: "Grade de l'alignement", type: "stat" },
  "ph": { text: "Points d'honneur", type: "stat" },
  "ps": { text: "Points de déshonneur", type: "stat" },

  // --- GÉOGRAPHIE ---
  "ma": { text: "Être sur la carte d'ID %1", type: "stat" },
  "za": { text: "Être dans la zone d'ID %1", type: "stat" },
  "sub": { text: "Être dans la sous-zone d'ID %1", type: "stat" }
};

// Traduction officielle DofusDB des opérateurs mathématiques
export const operatorMapping = {
  ">": "supérieur à",
  "<": "inférieur à",
  "=": "égal à",
  "==": "égal à",
  "!=": "différent de",
  "!": "différent de",
  ">=": "supérieur ou égal à",
  "<=": "inférieur ou égal à"
};

// Composant pour charger dynamiquement le nom d'un métier depuis DofusDB
const ConditionJobFetcher = ({ jobId, opText, level }) => {
  const [jobName, setJobName] = useState(null);

  useEffect(() => {
    fetch(`https://api.dofusdb.fr/jobs/${jobId}`)
      .then(r => r.json())
      .then(d => setJobName(d.name?.fr || `Métier ${jobId}`))
      .catch(() => setJobName(`Métier ${jobId}`));
  }, [jobId]);

  return <span>Niveau de <strong>{jobName || '...'}</strong> {opText} {level}</span>;
};

// Composant pour charger dynamiquement le nom d'un objet (gère la quantité comme DofusDB)
const ConditionItemFetcher = ({ itemId, quantity, opText }) => {
  const [name, setName] = useState(null);

  useEffect(() => {
    fetch(`https://api.dofusdb.fr/items/${itemId}`)
      .then(r => r.json())
      .then(d => setName(d.name?.fr || `Objet ${itemId}`))
      .catch(() => setName(`Objet ${itemId}`));
  }, [itemId]);

  if (!name) return <span>Chargement de l'objet...</span>;

  if (quantity) {
    return <span>Posséder l'objet <strong>'{name}'</strong> en quantité {opText} {quantity}</span>;
  }
  return <span>Posséder l'objet <strong>'{name}'</strong></span>;
};

// Composant pour charger le nom d'une quête
const ConditionQuestFetcher = ({ questId, typeLabel }) => {
  const [name, setName] = useState(null);

  useEffect(() => {
    fetch(`https://api.dofusdb.fr/quests/${questId}`)
      .then(r => r.json())
      .then(d => setName(d.name?.fr || `Quête ${questId}`))
      .catch(() => setName(`Quête ${questId}`));
  }, [questId]);

  return <span>{typeLabel} <strong>{name || '...'}</strong></span>;
};

// Composant pour charger le texte d'un objectif de quête
const ConditionQuestObjectiveFetcher = ({ objectiveId }) => {
  const [text, setText] = useState(null);

  useEffect(() => {
    fetch(`https://api.dofusdb.fr/quest-objectives/${objectiveId}`)
      .then(r => r.json())
      .then(d => {
        // Nettoyer les balises du type {npc,4344} ou {item,19633}
        let cleanText = d.text?.fr || `Objectif ${objectiveId}`;
        cleanText = cleanText.replace(/\{npc,(\d+)\}/g, 'un PNJ');
        cleanText = cleanText.replace(/\{item,(\d+)\}/g, 'un objet');
        setText(cleanText);
      })
      .catch(() => setText(`Objectif ${objectiveId}`));
  }, [objectiveId]);

  return <span>Objectif de quête : <strong>{text || '...'}</strong></span>;
};

// Composant pour charger le nom d'un succès
const ConditionAchievementFetcher = ({ achievementId }) => {
  const [name, setName] = useState(null);

  useEffect(() => {
    fetch(`https://api.dofusdb.fr/achievements/${achievementId}`)
      .then(r => r.json())
      .then(d => setName(d.name?.fr || `Succès ${achievementId}`))
      .catch(() => setName(`Succès ${achievementId}`));
  }, [achievementId]);

  return <span>Succès déverrouillé : <strong>{name || '...'}</strong></span>;
};

export const parseDropCondition = (condition) => {
  if (!condition || typeof condition !== 'string') return null;

  // Séparation propre identique au moteur de rendu d'Ankama
  let cleanText = condition.replace(/&/g, "\n et ").replace(/\|/g, "\n ou ").replace(/\(/g, '').replace(/\)/g, '');

  return (
    <div style={{ lineHeight: '1.6' }}>
      {cleanText.split('\n').map((line, i) => {
        const trimmedLine = line.trim();
        if (!trimmedLine) return null;

        const isOperator = trimmedLine.startsWith('et ') || trimmedLine.startsWith('ou ');
        const operatorLabel = isOperator ? trimmedLine.split(' ')[0] : '';
        const rawCondition = isOperator ? trimmedLine.substring(trimmedLine.indexOf(' ') + 1).trim() : trimmedLine;

        // Extraction robuste Code / Opérateur / Valeur
        const match = rawCondition.match(/^([a-zA-Z]+)\s*([!<=>]+)\s*([0-9,]+)$/);

        if (match) {
          const code = match[1];
          const op = match[2];
          const value = match[3];

          const mapData = criteriaMapping[code.toLowerCase()];
          const opText = operatorMapping[op] || op;

          if (mapData) {
            // 1. Fonctions sur-mesure (Abonnement, Temporis, Saisons, Chasse)
            if (mapData.type === 'custom' && typeof mapData.custom === 'function') {
              return (
                <div key={i} style={{ paddingLeft: '15px' }}>
                  {isOperator && <strong style={{ color: '#fff', marginRight: '6px' }}>{operatorLabel}</strong>}
                  <span>{mapData.custom(op, value)}</span>
                </div>
              );
            }

            // 2. Format Métier (Pj > 41,29)
            if (mapData.type === 'job') {
              const [jobId, level] = value.split(',');
              return (
                <div key={i} style={{ paddingLeft: '15px' }}>
                  {isOperator && <strong style={{ color: '#fff', marginRight: '6px' }}>{operatorLabel}</strong>}
                  <ConditionJobFetcher jobId={jobId} opText={opText} level={level || 0} />
                </div>
              );
            }

            // 3. Format Objets (PO < 19633,5)
            if (mapData.type === 'item') {
              const [itemId, quantity] = value.split(',');
              return (
                <div key={i} style={{ paddingLeft: '15px' }}>
                  {isOperator && <strong style={{ color: '#fff', marginRight: '6px' }}>{operatorLabel}</strong>}
                  <ConditionItemFetcher itemId={itemId} quantity={quantity} opText={opText} />
                </div>
              );
            }

            // 4. Format Quêtes (Qa, Qf)
            if (mapData.type === 'quest') {
              const typeLabel = code.toLowerCase() === 'qa' ? "Quête active :" : "Quête terminée :";
              return (
                <div key={i} style={{ paddingLeft: '15px' }}>
                  {isOperator && <strong style={{ color: '#fff', marginRight: '6px' }}>{operatorLabel}</strong>}
                  <ConditionQuestFetcher questId={value} typeLabel={typeLabel} />
                </div>
              );
            }

            // 4bis. Format Objectif de quête (Qo)
            if (mapData.type === 'quest-objective') {
              return (
                <div key={i} style={{ paddingLeft: '15px' }}>
                  {isOperator && <strong style={{ color: '#fff', marginRight: '6px' }}>{operatorLabel}</strong>}
                  <ConditionQuestObjectiveFetcher objectiveId={value} />
                </div>
              );
            }

            // 5. Format Succès (SE)
            if (mapData.type === 'achievement') {
              return (
                <div key={i} style={{ paddingLeft: '15px' }}>
                  {isOperator && <strong style={{ color: '#fff', marginRight: '6px' }}>{operatorLabel}</strong>}
                  <ConditionAchievementFetcher achievementId={value} />
                </div>
              );
            }

            // 6. Caractéristiques de base (Force, Niveau, PV...)
            return (
              <div key={i} style={{ paddingLeft: '15px' }}>
                {isOperator && <strong style={{ color: '#fff', marginRight: '6px' }}>{operatorLabel}</strong>}
                <span>{mapData.text} {opText} {value}</span>
              </div>
            );
          }

          // Sécurité si le code de deux lettres n'est pas dans l'objet principal
          return (
            <div key={i} style={{ paddingLeft: '15px' }}>
              {isOperator && <strong style={{ color: '#fff', marginRight: '6px' }}>{operatorLabel}</strong>}
              <span>{code} {opText} {value}</span>
            </div>
          );
        }

        // Sécurité ultime si la ligne est corrompue
        return (
          <div key={i} style={{ paddingLeft: '15px' }}>
            {isOperator && <strong style={{ color: '#fff', marginRight: '6px' }}>{operatorLabel}</strong>}
            <span>{rawCondition}</span>
          </div>
        );
      })}
    </div>
  );
};