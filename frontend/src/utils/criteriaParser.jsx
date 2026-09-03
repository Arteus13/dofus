import React, { useState, useEffect } from 'react';

// Cache global en mémoire pour éviter les requêtes répétées sur les mêmes critères
const criterionApiCache = new Map();

/**
 * Extrait récursivement le texte lisible depuis l'arbre d'objets retourné par DofusDB
 */
function stringifyNode(node) {
  if (node === null || node === undefined) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(stringifyNode).join('');
  
  if (typeof node === 'object') {
    // Coordonnées de carte [X, Y]
    if (node.posX !== undefined && node.posY !== undefined) {
      return `[${node.posX}, ${node.posY}]`;
    }
    // Entités avec nom (Items, Quêtes, Métiers, Succès, Monstres...)
    if (node.name && typeof node.name === 'object' && node.name.fr) {
      return node.name.fr;
    }
    if (typeof node.name === 'string') {
      return node.name;
    }
    // Objectifs de quêtes avec description textuelle
    if (node.text && typeof node.text === 'object' && node.text.fr) {
      let t = node.text.fr;
      t = t.replace(/\{npc,(\d+)\}/g, 'le PNJ');
      t = t.replace(/\{item,(\d+)\}/g, "l'objet");
      return t;
    }
    if (typeof node.text === 'string') {
      return node.text;
    }
    // Titres / Altérations
    if (node.title && typeof node.title === 'object' && node.title.fr) {
      return node.title.fr;
    }
    return node.id ? `#${node.id}` : '';
  }
  return '';
}

/**
 * Décompose la réponse de l'API DofusDB en lignes logiques structurées
 */
function parseCriterionResponse(data) {
  const rawLines = [];

  function processItem(item, parentOp = null) {
    if (!item) return;

    if (Array.isArray(item)) {
      let currentGroup = [];
      let currentOp = null;

      for (let i = 0; i < item.length; i++) {
        const el = item[i];
        if (el === '&' || el === '|') {
          if (currentGroup.length > 0) {
            rawLines.push({ op: currentOp || parentOp, text: stringifyNode(currentGroup).trim() });
            currentGroup = [];
          }
          currentOp = el === '&' ? 'ET' : 'OU';
        } else {
          currentGroup.push(el);
        }
      }
      if (currentGroup.length > 0) {
        rawLines.push({ op: currentOp || parentOp, text: stringifyNode(currentGroup).trim() });
      }
    } else {
      rawLines.push({ op: parentOp, text: stringifyNode(item).trim() });
    }
  }

  processItem(data);

  // Découpage propre des clauses "OU" internes
  const finalLines = [];
  rawLines.forEach((l) => {
    if (l.text.includes('|')) {
      const parts = l.text.split('|').map(s => s.trim()).filter(Boolean);
      parts.forEach((p, idx) => {
        finalLines.push({
          op: idx === 0 ? l.op : 'OU',
          text: p,
          isOr: idx > 0 || l.op === 'OU'
        });
      });
    } else {
      finalLines.push(l);
    }
  });

  return finalLines.filter(l => l.text.length > 0);
}

/**
 * Composant React affichant les conditions traduites via l'API officielle de DofusDB
 */
export const DropCondition = ({ condition }) => {
  const [lines, setLines] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!condition || typeof condition !== 'string') {
      setLines([]);
      setLoading(false);
      return;
    }

    // Vérifier le cache en premier
    if (criterionApiCache.has(condition)) {
      setLines(criterionApiCache.get(condition));
      setLoading(false);
      return;
    }

    setLoading(true);
    fetch(`https://api.dofusdb.fr/criterion/${encodeURIComponent(condition)}?lang=fr`)
      .then(res => res.json())
      .then(data => {
        const parsed = parseCriterionResponse(data);
        criterionApiCache.set(condition, parsed);
        setLines(parsed);
        setLoading(false);
      })
      .catch(err => {
        console.error("Erreur lors de la traduction du critère via DofusDB:", err);
        // Fallback local propre en cas d'erreur de réseau
        const fallbackText = condition.replace(/&/g, ' ET ').replace(/\|/g, ' OU ');
        const fallback = [{ op: null, text: fallbackText }];
        criterionApiCache.set(condition, fallback);
        setLines(fallback);
        setLoading(false);
      });
  }, [condition]);

  if (loading && !lines) {
    return (
      <div style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '13px' }}>
        Traduction des conditions en cours...
      </div>
    );
  }

  if (!lines || lines.length === 0) {
    return <span>{condition}</span>;
  }

  return (
    <div className="criteria-container" style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
      {lines.map((line, idx) => (
        <div
          key={idx}
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '6px',
            fontSize: '13.5px',
            lineHeight: '1.4',
            paddingLeft: line.isOr ? '14px' : '0px',
            color: '#e2e8f0'
          }}
        >
          <span style={{ color: '#94a3b8', fontWeight: 'bold' }}>-</span>
          {line.op === 'OU' && (
            <span style={{ color: '#fde047', fontWeight: '600', marginRight: '2px' }}>ou</span>
          )}
          <span>{line.text}</span>
        </div>
      ))}
    </div>
  );
};

/**
 * Fonction d'aide pour compatibilité avec l'existant
 */
export const parseDropCondition = (condition) => {
  if (!condition) return null;
  return <DropCondition condition={condition} />;
};

export default DropCondition;