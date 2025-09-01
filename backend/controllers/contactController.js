const { Contact, Tag, Note } = require('../models');
const { parseCsv, generateCsv } = require('../utils/csv');
const { Op } = require('sequelize');

// CRUD Contact
exports.create = async (req, res) => {
  try {
    const contact = await Contact.create(req.body);
    res.status(201).json(contact);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Recherche avancée + pagination + tri
exports.getAll = async (req, res) => {
  try {
    const {
      tagIds, actif, nom, prenom, email, telephone, statut, ville, pays, entreprise, search, page = 1, limit = 25, sort = 'date_creation', order = 'DESC'
    } = req.query;
    let where = {};
    if (actif !== undefined && actif !== '') where.actif = actif === 'true' || actif === true || actif === 1 || actif === '1';
    if (nom) where.nom = { [Op.like]: `%${nom}%` };
    if (prenom) where.prenom = { [Op.like]: `%${prenom}%` };
    if (email) where.email = { [Op.like]: `%${email}%` };
    if (telephone) where.telephone = { [Op.like]: `%${telephone}%` };
    if (statut) where.statut = statut;
    if (ville) where.ville = { [Op.like]: `%${ville}%` };
    if (pays) where.pays = { [Op.like]: `%${pays}%` };
    if (entreprise) where.entreprise = { [Op.like]: `%${entreprise}%` };
    // Recherche intelligente sur tous les champs principaux
    if (search && search.trim() !== '') {
      where[Op.or] = [
        { nom: { [Op.like]: `%${search}%` } },
        { prenom: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { telephone: { [Op.like]: `%${search}%` } },
        { ville: { [Op.like]: `%${search}%` } },
        { entreprise: { [Op.like]: `%${search}%` } },
        { home_club: { [Op.like]: `%${search}%` } },
        { nationalite: { [Op.like]: `%${search}%` } },
        { code_postal: { [Op.like]: `%${search}%` } },
        { pays: { [Op.like]: `%${search}%` } },
        { remarques: { [Op.like]: `%${search}%` } }
      ];
    }
    let include = [
      { model: Tag, as: 'tags', through: { attributes: [] } },
      { model: Note, as: 'notes' }
    ];
    if (tagIds) {
      include[0].where = { id: tagIds.split(',') };
    }
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { count, rows } = await Contact.findAndCountAll({
      where,
      include,
      offset,
      limit: parseInt(limit),
      order: [[sort, order]]
    });
    res.json({ total: count, page: parseInt(page), limit: parseInt(limit), data: rows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const contact = await Contact.findByPk(req.params.id, {
      include: [
        { model: Tag, as: 'tags', through: { attributes: [] } },
        { model: Note, as: 'notes' },
        { model: Category, as: 'category' },
        { model: Distribution, as: 'distribution' }
      ]
    });
    if (!contact) return res.status(404).json({ message: 'Contact non trouvé' });
    res.json(contact);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const contact = await Contact.findByPk(req.params.id);
    if (!contact) return res.status(404).json({ message: 'Contact non trouvé' });
    await contact.update(req.body);
    res.json(contact);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const contact = await Contact.findByPk(req.params.id);
    if (!contact) return res.status(404).json({ message: 'Contact non trouvé' });
    await contact.destroy();
    res.json({ message: 'Contact supprimé' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Désactiver un contact (actif = false)
exports.disable = async (req, res) => {
  try {
    const contact = await Contact.findByPk(req.params.id);
    if (!contact) return res.status(404).json({ message: 'Contact non trouvé' });
    contact.actif = false;
    await contact.save();
    res.json(contact);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Tags
exports.addTag = async (req, res) => {
  try {
    const contact = await Contact.findByPk(req.params.id);
    const tag = await Tag.findByPk(req.body.tagId);
    if (!contact || !tag) return res.status(404).json({ message: 'Contact ou tag non trouvé' });
    await contact.addTag(tag);
    res.json({ message: 'Tag associé' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
exports.removeTag = async (req, res) => {
  try {
    const contact = await Contact.findByPk(req.params.id);
    const tag = await Tag.findByPk(req.body.tagId);
    if (!contact || !tag) return res.status(404).json({ message: 'Contact ou tag non trouvé' });
    await contact.removeTag(tag);
    res.json({ message: 'Tag dissocié' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Notes (CRUD sur les notes d'un contact)
exports.addNote = async (req, res) => {
  try {
    const contact = await Contact.findByPk(req.params.id);
    if (!contact) return res.status(404).json({ message: 'Contact non trouvé' });
    const note = await Note.create({
      contact_id: contact.id,
      contenu: req.body.contenu,
      auteur: req.body.auteur || 'Système'
    });
    res.status(201).json(note);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
exports.updateNote = async (req, res) => {
  try {
    const note = await Note.findByPk(req.params.noteId);
    if (!note) return res.status(404).json({ message: 'Note non trouvée' });
    await note.update(req.body);
    res.json(note);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
exports.deleteNote = async (req, res) => {
  try {
    const note = await Note.findByPk(req.params.noteId);
    if (!note) return res.status(404).json({ message: 'Note non trouvée' });
    await note.destroy();
    res.json({ message: 'Note supprimée' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Import CSV
exports.importCsv = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Fichier manquant' });
    const contacts = await parseCsv(req.file.path);
    
    // Process categories and distributions
    const categoryNames = [...new Set(contacts.map(c => c._category_name).filter(Boolean))];
    const distributionNames = [...new Set(contacts.map(c => c._distribution_name).filter(Boolean))];
    
    // Create categories and distributions if they don't exist
    const categoryMap = {};
    for (const categoryName of categoryNames) {
      const [category] = await Category.findOrCreate({
        where: { nom: categoryName },
        defaults: { nom: categoryName }
      });
      categoryMap[categoryName] = category.id;
    }
    
    const distributionMap = {};
    for (const distributionName of distributionNames) {
      const [distribution] = await Distribution.findOrCreate({
        where: { nom: distributionName },
        defaults: { nom: distributionName }
      });
      distributionMap[distributionName] = distribution.id;
    }
    
    // Map contacts to include category_id and distribution_id
    const processedContacts = contacts.map(contact => {
      const processed = { ...contact };
      if (contact._category_name && categoryMap[contact._category_name]) {
        processed.category_id = categoryMap[contact._category_name];
      }
      if (contact._distribution_name && distributionMap[contact._distribution_name]) {
        processed.distribution_id = distributionMap[contact._distribution_name];
      }
      // Remove temporary fields
      delete processed._category_name;
      delete processed._distribution_name;
      return processed;
    });
    
    const created = await Contact.bulkCreate(processedContacts);
    res.json({ 
      message: `${created.length} contacts importés`,
      categories_created: categoryNames.length,
      distributions_created: distributionNames.length
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
// Export CSV
exports.exportCsv = async (req, res) => {
  try {
    const contacts = await Contact.findAll();
    const csv = generateCsv(contacts);
    res.header('Content-Type', 'text/csv');
    res.attachment('contacts.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}; 