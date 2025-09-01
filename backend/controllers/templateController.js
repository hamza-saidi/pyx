const { ModeleEmail } = require('../models');

// CRUD
exports.create = async (req, res) => {
  try {
    const template = await ModeleEmail.create(req.body);
    res.status(201).json(template);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getAll = async (req, res) => {
  try {
    const templates = await ModeleEmail.findAll();
    res.json(templates);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const template = await ModeleEmail.findByPk(req.params.id);
    if (!template) return res.status(404).json({ message: 'Modèle non trouvé' });
    res.json(template);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const template = await ModeleEmail.findByPk(req.params.id);
    if (!template) return res.status(404).json({ message: 'Modèle non trouvé' });
    await template.update(req.body);
    res.json(template);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const template = await ModeleEmail.findByPk(req.params.id);
    if (!template) return res.status(404).json({ message: 'Modèle non trouvé' });
    await template.destroy();
    res.json({ message: 'Modèle supprimé' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}; 