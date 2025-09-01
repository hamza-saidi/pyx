const { Utilisateur } = require('../models');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const config = require('../config-temp');

exports.register = async (req, res) => {
  try {
    const { nom, email, mot_de_passe, role } = req.body;
    const existing = await Utilisateur.findOne({ where: { email } });
    if (existing) return res.status(400).json({ message: 'Email déjà utilisé' });
    const hash = await bcrypt.hash(mot_de_passe, 10);
    const user = await Utilisateur.create({ nom, email, mot_de_passe: hash, role });
    res.status(201).json({ id: user.id, nom: user.nom, email: user.email, role: user.role });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, mot_de_passe } = req.body;
    const user = await Utilisateur.findOne({ where: { email } });
    if (!user) return res.status(400).json({ message: 'Email ou mot de passe incorrect' });
    const valid = await bcrypt.compare(mot_de_passe, user.mot_de_passe);
    if (!valid) return res.status(400).json({ message: 'Email ou mot de passe incorrect' });
    const secret = process.env.JWT_SECRET || (config && config.jwt && config.jwt.secret);
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, secret, { expiresIn: '12h' });
    res.json({ token, user: { id: user.id, nom: user.nom, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await Utilisateur.findByPk(req.user.id, { attributes: { exclude: ['mot_de_passe'] } });
    if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}; 