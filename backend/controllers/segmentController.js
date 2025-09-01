const { Segment, Contact } = require('../models');
const { Op } = require('sequelize');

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
    
    // Calculer le nombre de clients pour chaque segment
    const segmentsWithCount = await Promise.all(segments.map(async (segment) => {
      let where = {};
      
      // Debug: afficher les critères
      console.log('=== SEGMENT:', segment.nom, '===');
      console.log('Critères bruts:', segment.criteres);
      console.log('Type des critères:', typeof segment.criteres);
      
      // Parser les critères si c'est une chaîne JSON
      let criteres = segment.criteres;
      if (typeof segment.criteres === 'string') {
        try {
          criteres = JSON.parse(segment.criteres);
          console.log('Critères parsés:', JSON.stringify(criteres));
        } catch (e) {
          console.log('Erreur parsing JSON:', e.message);
          criteres = {};
        }
      }
      
      // Liste des colonnes valides de la table Contact
      const validColumns = [
        'id', 'prenom', 'nom', 'email', 'telephone', 'sexe', 'handicap', 
        'home_club', 'date_naissance', 'nationalite', 'type_client', 
        'ville', 'entreprise', 'remarques', 'actif', 'date_creation', 
        'adresse', 'code_postal', 'pays', 'statut', 'source', 
        'metadata', 'historique', 'date_inscription', 'consentement_rgpd'
      ];
      
      if (criteres && typeof criteres === 'object') {
        Object.entries(criteres).forEach(([key, value]) => {
          console.log('Traitement critère:', key, '=', value, 'Type:', typeof value);
          
          // Vérifier que la clé est une colonne valide
          if (validColumns.includes(key) && value !== '' && value !== null && value !== undefined) {
            where[key] = value;
            console.log('Ajouté au where:', key, '=', value);
          } else {
            console.log('Critère ignoré (colonne invalide ou valeur vide):', key, '=', value);
          }
        });
      } else {
        console.log('Pas de critères ou critères invalides');
      }
      
      // Debug: afficher la clause where construite
      console.log('Where clause finale pour', segment.nom, ':', JSON.stringify(where));
      
      let count = 0;
      try {
        count = await Contact.count({ where });
        console.log('Nombre de clients pour', segment.nom, ':', count);
      } catch (countError) {
        console.error('Erreur lors du comptage pour', segment.nom, ':', countError.message);
        count = 0;
      }
      
      console.log('---');
      
      return {
        ...segment.toJSON(),
        nb_clients: count
      };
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
    await segment.destroy();
    res.json({ message: 'Segment supprimé' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Lister les contacts correspondant aux critères du segment
exports.getContacts = async (req, res) => {
  try {
    const segment = await Segment.findByPk(req.params.id);
    if (!segment) return res.status(404).json({ message: 'Segment non trouvé' });
    // Les critères sont stockés en JSON, ex: { "handicap": { "$lt": 10 }, "ville": "Tunis" }
    let where = {};
    if (segment.criteres) {
      Object.entries(segment.criteres).forEach(([key, value]) => {
        if (typeof value === 'object' && value !== null) {
          // Opérateur Sequelize (ex: { "$lt": 10 })
          const opKey = Object.keys(value)[0];
          where[key] = { [Op[opKey.replace('$', '')]]: value[opKey] };
        } else {
          where[key] = value;
        }
      });
    }
    const contacts = await Contact.findAll({ where });
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}; 