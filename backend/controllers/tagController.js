const { Tag, Contact } = require('../models');

// CRUD
exports.create = async (req, res) => {
  try {
    const tag = await Tag.create(req.body);
    res.status(201).json(tag);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getAll = async (req, res) => {
  try {
    const tags = await Tag.findAll();
    res.json(tags);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const tag = await Tag.findByPk(req.params.id);
    if (!tag) return res.status(404).json({ message: 'Tag non trouvé' });
    res.json(tag);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const tag = await Tag.findByPk(req.params.id);
    if (!tag) return res.status(404).json({ message: 'Tag non trouvé' });
    await tag.update(req.body);
    res.json(tag);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const tag = await Tag.findByPk(req.params.id);
    if (!tag) return res.status(404).json({ message: 'Tag non trouvé' });
    await tag.destroy();
    res.json({ message: 'Tag supprimé' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Lister les contacts associés à un tag
exports.getContacts = async (req, res) => {
  try {
    const tag = await Tag.findByPk(req.params.id, {
      include: [{ model: Contact, as: 'contacts', through: { attributes: [] } }]
    });
    if (!tag) return res.status(404).json({ message: 'Tag non trouvé' });
    res.json(tag.contacts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}; 