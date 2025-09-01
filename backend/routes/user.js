const express = require('express');
const router = express.Router();
const { Utilisateur } = require('../models');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Liste tous les utilisateurs (admin)
router.get('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  const users = await Utilisateur.findAll({ attributes: { exclude: ['mot_de_passe'] } });
  res.json(users);
});

// Supprimer un utilisateur (admin)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  const user = await Utilisateur.findByPk(req.params.id);
  if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé' });
  await user.destroy();
  res.json({ message: 'Utilisateur supprimé' });
});

module.exports = router; 