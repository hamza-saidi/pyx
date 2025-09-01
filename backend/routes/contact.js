const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');
const { authenticateToken } = require('../middleware/auth');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

// CRUD
router.post('/', authenticateToken, contactController.create);
router.get('/', authenticateToken, contactController.getAll);
router.get('/:id', authenticateToken, contactController.getOne);
router.put('/:id', authenticateToken, contactController.update);
router.delete('/:id', authenticateToken, contactController.delete);

// Désactiver
router.patch('/:id/disable', authenticateToken, contactController.disable);

// Tags
router.post('/:id/tags', authenticateToken, contactController.addTag);
router.delete('/:id/tags', authenticateToken, contactController.removeTag);

// Import/export CSV
router.post('/import', authenticateToken, upload.single('file'), contactController.importCsv);
router.get('/export', authenticateToken, contactController.exportCsv);

// Recherche avancée, pagination, tri : GET /?nom=&email=&statut=&ville=&pays=&page=&limit=&sort=&order=

// Notes
router.post('/:id/notes', authenticateToken, contactController.addNote);
router.put('/:id/notes/:noteId', authenticateToken, contactController.updateNote);
router.delete('/:id/notes/:noteId', authenticateToken, contactController.deleteNote);

module.exports = router; 