const express = require('express');
const router = express.Router();
const templateController = require('../controllers/templateController');
const { authenticateToken } = require('../middleware/auth');

// CRUD
router.post('/', authenticateToken, templateController.create);
router.get('/', authenticateToken, templateController.getAll);
router.get('/:id', authenticateToken, templateController.getOne);
router.put('/:id', authenticateToken, templateController.update);
router.delete('/:id', authenticateToken, templateController.delete);

module.exports = router; 