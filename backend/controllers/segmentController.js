const { Segment, Contact, Tag, CampagneEmail } = require('../models');
const { Op } = require('sequelize');

// Construit la requête Sequelize (where, include) à partir des critères
function buildContactQueryFromCriteria(rawCriteres, helpers = {}) {
  const normalizeGender = (value) => {
    if (value === undefined || value === null) return null;
    const v = String(value).trim().toLowerCase();
    const males = new Set(['h','homme','male','m','masculin','man','men','garçon','garcon','monsieur']);
    const females = new Set(['f','femme','female','feminin','féminin','feminine','woman','women','w','lady','girl','madame','mme','femmes']);
    if (males.has(v)) return { __normalized: 'Homme' };
    if (females.has(v)) return { __normalized: 'Femme' };
    return null;
  };
  const { tagsByIds } = helpers;
  // Supporter critères pouvant être stringifié en JSON
  let criteres = rawCriteres;
  if (typeof criteres === 'string') {
    try { criteres = JSON.parse(criteres); } catch { criteres = {}; }
  }

  const where = {};
  const include = [];

  if (!criteres || typeof criteres !== 'object') {
    return { where, include };
  }

  // Normalisations de valeurs usuelles
  if (criteres.sexe) {
    const norm = normalizeGender(criteres.sexe);
    if (norm) criteres.sexe = norm;
    else if (String(criteres.sexe).trim().toLowerCase() === 'autre' || String(criteres.sexe).trim().toLowerCase() === 'other') {
      criteres.sexe = { __normalized: 'Autre' };
    }
  }
  if (typeof criteres.actif === 'string') {
    const v = criteres.actif.toLowerCase();
    if (['oui', 'true', '1'].includes(v)) criteres.actif = true;
    if (['non', 'false', '0'].includes(v)) criteres.actif = false;
  }

  // Egalités directes
  const equalityKeys = [
    'type_client', 'ville', 'sexe', 'nationalite', 'actif',
    'category_id', 'distribution_id', 'statut', 'source'
  ];
  equalityKeys.forEach((key) => {
    const value = criteres[key];
    if (Array.isArray(value)) {
      if (value.length > 0) {
        where[key] = { [Op.in]: value };
      }
      return;
    }
    // Support mapping for sexe variants
    if (value && typeof value === 'object' && value.__normalized) {
      const normalized = value.__normalized;
      if (normalized === 'Homme') {
        where[key] = { [Op.in]: ['Homme', 'H', 'M', 'Male', 'Masculin'] };
      } else if (normalized === 'Femme') {
        where[key] = { [Op.in]: ['Femme', 'F', 'Female', 'Feminin', 'Féminin'] };
      } else {
        where[key] = normalized;
      }
      return;
    }
    if (value !== '' && value !== null && value !== undefined) {
      where[key] = typeof value === 'string' ? value.trim() : value;
    }
  });

  // Plage de handicap
  if (criteres.handicap_min !== '' && criteres.handicap_min !== undefined && criteres.handicap_min !== null) {
    where.handicap = { ...(where.handicap || {}), [Op.gte]: Number(criteres.handicap_min) };
  }
  if (criteres.handicap_max !== '' && criteres.handicap_max !== undefined && criteres.handicap_max !== null) {
    where.handicap = { ...(where.handicap || {}), [Op.lte]: Number(criteres.handicap_max) };
  }

  // Tags (au moins un des tags)
  if (Array.isArray(criteres.tag_ids) && criteres.tag_ids.length > 0) {
    include.push({
      model: Tag,
      as: 'tags',
      where: { id: criteres.tag_ids },
      through: { attributes: [] },
      required: true
    });
  }

  return { where, include };
}

// CRUD
exports.create = async (req, res) => {
  try {
    const segment = await Segment.create(req.body);
    res.status(201).json(segment);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getAll = async (req, res) => {
  try {
    const segments = await Segment.findAll();

    // Calculer le nombre de clients pour chaque segment (incluant tags, catégories, distributions, handicap)
    const segmentsWithCount = await Promise.all(segments.map(async (segment) => {
      const { where, include } = buildContactQueryFromCriteria(segment.criteres);
      let count = 0;
      try {
        count = await Contact.count({ where, include, distinct: true });
      } catch (countError) {
        console.error('Erreur lors du comptage pour', segment.nom, ':', countError.message);
        count = 0;
      }

      return { ...segment.toJSON(), nb_clients: count };
    }));

    res.json(segmentsWithCount);
  } catch (err) {
    console.error('Erreur dans getAll segments:', err);
    res.status(500).json({ message: err.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const segment = await Segment.findByPk(req.params.id);
    if (!segment) return res.status(404).json({ message: 'Segment non trouvé' });
    res.json(segment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const segment = await Segment.findByPk(req.params.id);
    if (!segment) return res.status(404).json({ message: 'Segment non trouvé' });
    await segment.update(req.body);
    res.json(segment);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const segment = await Segment.findByPk(req.params.id);
    if (!segment) return res.status(404).json({ message: 'Segment non trouvé' });
    // Vérifier références dans campagnes
    const blocking = await CampagneEmail.findAll({ where: { segment_id: segment.id }, attributes: ['id', 'titre', 'statut'] });
    if (blocking.length > 0) {
      return res.status(409).json({
        message: `Impossible de supprimer: segment utilisé par ${blocking.length} campagne(s). Supprimez ou détachez ces campagnes d'abord.`,
        campaigns: blocking
      });
    }
    await segment.destroy();
    res.json({ message: 'Segment supprimé' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Détacher des campagnes d'un segment (mettre segment_id à null)
exports.detachCampaigns = async (req, res) => {
  try {
    const { id } = req.params;
    const { campaignIds } = req.body || {};
    if (!Array.isArray(campaignIds) || campaignIds.length === 0) {
      return res.status(400).json({ message: 'campaignIds requis' });
    }
    const updated = await CampagneEmail.update(
      { segment_id: null },
      { where: { id: campaignIds, segment_id: id } }
    );
    res.json({ updated: updated?.[0] || 0 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
// Lister les contacts correspondant aux critères du segment
exports.getContacts = async (req, res) => {
  try {
    const segment = await Segment.findByPk(req.params.id);
    if (!segment) return res.status(404).json({ message: 'Segment non trouvé' });

    const { where, include } = buildContactQueryFromCriteria(segment.criteres);
    const contacts = await Contact.findAll({ where, include, distinct: true });
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}; 

// Calculer un nombre de contacts à la volée depuis des critères (prévisualisation)
exports.previewCount = async (req, res) => {
  try {
    const { criteres } = req.body || {};
    const { where, include } = buildContactQueryFromCriteria(criteres);
    const count = await Contact.count({ where, include, distinct: true });
    res.json({ count });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};