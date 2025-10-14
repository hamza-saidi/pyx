const { Contact, Tag, Note, Category, Distribution, Segment } = require('../models');
const { parseFile, generateCsv, generateExcel } = require('../utils/csv');
const BatchProcessor = require('../utils/batchProcessor');
const { Op } = require('sequelize');

// CRUD Contact
exports.create = async (req, res) => {
  try {
    // Email uniqueness check (case-insensitive logic delegated to DB collation)
    if (!req.body.email) {
      return res.status(400).json({ message: 'Email requis' });
    }
    const existing = await Contact.findOne({ where: { email: req.body.email } });
    if (existing) {
      return res.status(400).json({ message: 'Un contact avec cet email existe déjà' });
    }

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
      tagIds, actif, nom, prenom, email, telephone, statut, ville, pays, entreprise, search, page = 1, limit = 25, sort = 'date_creation', order = 'DESC', categoryId, distributionId, segmentIds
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
    // Filtrage serveur par catégorie / distribution
    if (categoryId) where.category_id = categoryId;
    if (distributionId) where.distribution_id = distributionId;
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
      { model: Note, as: 'notes' },
      { model: Category, as: 'category' },
      { model: Distribution, as: 'distribution' }
    ];
    // Appliquer critères de segment si présent (supporte un seul id pour l'instant)
    if (segmentIds) {
      const segId = Array.isArray(segmentIds) ? segmentIds[0] : String(segmentIds).split(',')[0];
      if (segId) {
        const segment = await Segment.findByPk(segId);
        if (segment && segment.criteres) {
          let criteres = segment.criteres;
          if (typeof criteres === 'string') {
            try { criteres = JSON.parse(criteres); } catch { criteres = {}; }
          }
          const equalityKeys = ['type_client','ville','nationalite','category_id','distribution_id','statut','source','actif'];
          equalityKeys.forEach((key) => {
            const value = criteres[key];
            if (Array.isArray(value) && value.length > 0) where[key] = { [Op.in]: value };
            else if (value !== '' && value !== null && value !== undefined) where[key] = typeof value === 'string' ? value.trim() : value;
          });
          // Sexe normalisé
          if (criteres.sexe) {
            const v = String(criteres.sexe).trim().toLowerCase();
            const males = new Set(['h','homme','male','m','masculin','man','men','garçon','garcon','monsieur']);
            const females = new Set(['f','femme','female','feminin','féminin','feminine','woman','women','w','lady','girl','madame','mme','femmes']);
            if (males.has(v)) where.sexe = { [Op.in]: ['Homme','H','M','Male','Masculin'] };
            else if (females.has(v)) where.sexe = { [Op.in]: ['Femme','F','Female','Feminin','Féminin'] };
            else if (v === 'autre' || v === 'other') where.sexe = 'Autre';
            else where.sexe = criteres.sexe;
          }
          // Handicap range
          if (criteres.handicap_min !== '' && criteres.handicap_min !== undefined && criteres.handicap_min !== null) {
            where.handicap = { ...(where.handicap || {}), [Op.gte]: Number(criteres.handicap_min) };
          }
          if (criteres.handicap_max !== '' && criteres.handicap_max !== undefined && criteres.handicap_max !== null) {
            where.handicap = { ...(where.handicap || {}), [Op.lte]: Number(criteres.handicap_max) };
          }
          // Tags in segment
          if (Array.isArray(criteres.tag_ids) && criteres.tag_ids.length > 0) {
            include.push({ model: Tag, as: 'tags', where: { id: { [Op.in]: criteres.tag_ids } }, through: { attributes: [] }, required: true });
          }
        }
      }
    }
    if (tagIds) {
      include[0].where = { id: tagIds.split(',') };
    }
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { count, rows } = await Contact.findAndCountAll({
      where,
      include,
      offset,
      limit: parseInt(limit),
      order: [[sort, order]],
      distinct: true
    });
    res.json({ total: count, page: parseInt(page), limit: parseInt(limit), data: rows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Dashboard stats
exports.getStats = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);

    // Totals
    const totalContacts = await Contact.count();
    const activeContacts = await Contact.count({ where: { actif: true } });
    const newThisMonth = await Contact.count({ where: { date_creation: { [Op.gte]: startOfMonth } } });

    // By sexe
    const sexeRows = await Contact.findAll({
      attributes: ['sexe', [Contact.sequelize.fn('COUNT', Contact.sequelize.col('sexe')), 'count']],
      group: ['sexe']
    });
    const bySexe = {};
    sexeRows.forEach(r => { bySexe[r.sexe || 'Non spécifié'] = Number(r.get('count')) || 0; });

    // Top categories
    const catRows = await Contact.findAll({
      attributes: ['category_id', [Contact.sequelize.fn('COUNT', Contact.sequelize.col('category_id')), 'count']],
      include: [{ model: require('../models').Category, as: 'category', attributes: ['id', 'nom'], required: false }],
      group: ['category_id', 'category.id', 'category.nom'],
      order: [[Contact.sequelize.literal('count'), 'DESC']],
      limit: 10
    });
    const topCategories = catRows
      .filter(r => r.category)
      .map(r => ({ id: r.category.id, nom: r.category.nom, count: Number(r.get('count')) || 0 }));

    // Top distributions
    const distRows = await Contact.findAll({
      attributes: ['distribution_id', [Contact.sequelize.fn('COUNT', Contact.sequelize.col('distribution_id')), 'count']],
      include: [{ model: require('../models').Distribution, as: 'distribution', attributes: ['id', 'nom'], required: false }],
      group: ['distribution_id', 'distribution.id', 'distribution.nom'],
      order: [[Contact.sequelize.literal('count'), 'DESC']],
      limit: 10
    });
    const topDistributions = distRows
      .filter(r => r.distribution)
      .map(r => ({ id: r.distribution.id, nom: r.distribution.nom, count: Number(r.get('count')) || 0 }));

    // By country (pays)
    const paysRows = await Contact.findAll({
      attributes: ['pays', [Contact.sequelize.fn('COUNT', Contact.sequelize.col('pays')), 'count']],
      group: ['pays']
    });
    const byPays = {};
    paysRows.forEach(r => { byPays[r.pays || 'Non spécifié'] = Number(r.get('count')) || 0; });

    // Top tags (via join table)
    const sequelize = Contact.sequelize;
    const [tagCounts] = await sequelize.query(`
      SELECT t.id, t.nom, COUNT(ct.contact_id) as count
      FROM contact_tag ct
      JOIN tag t ON t.id = ct.tag_id
      GROUP BY t.id, t.nom
      ORDER BY count DESC
      LIMIT 15
    `);
    const topTags = tagCounts.map(r => ({ id: r.id, nom: r.nom, count: Number(r.count) || 0 }));

    res.json({
      totalContacts,
      activeContacts,
      newThisMonth,
      bySexe,
      byPays,
      topCategories,
      topDistributions,
      topTags
    });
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
    // Prevent email duplication on update
    if (req.body.email && req.body.email !== contact.email) {
      const existing = await Contact.findOne({ where: { email: req.body.email } });
      if (existing) {
        return res.status(400).json({ message: 'Un contact avec cet email existe déjà' });
      }
    }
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
    const force = String(req.query.force || '').toLowerCase() === '1' || String(req.query.force || '').toLowerCase() === 'true';
    try {
      await contact.destroy();
      return res.json({ message: 'Contact supprimé' });
    } catch (e) {
      // If FK constraint blocks deletion
      const msg = e?.original?.sqlMessage || e.message || '';
      const isFk = /foreign key constraint/i.test(msg);
      if (!isFk) throw e;
      if (!force) {
        return res.status(409).json({ 
          message: 'Ce contact est référencé par des envois d\'emails. Utilisez force=1 pour supprimer aussi son historique d\'envoi.',
          code: 'FK_CONSTRAINT'
        });
      }
      // Cascade delete envoi_email rows for this contact, then delete
      const { EnvoiEmail } = require('../models');
      await EnvoiEmail.destroy({ where: { contact_id: contact.id } });
      await contact.destroy();
      return res.json({ message: 'Contact et historique d\'envoi supprimés' });
    }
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

// Import Excel/CSV with duplicate elimination
exports.importFile = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Fichier manquant' });
    
    console.log(`Importing file: ${req.file.originalname}`);
    console.log(`File size: ${req.file.size} bytes`);
    console.log(`File mimetype: ${req.file.mimetype}`);
    
    let contacts;
    try {
      contacts = await parseFile(req.file.path);
      
      if (contacts.length === 0) {
        return res.status(400).json({ message: 'Aucun contact valide trouvé dans le fichier' });
      }
    } catch (parseError) {
      console.error('File parsing error:', parseError);
      return res.status(400).json({ 
        message: `Erreur lors du parsing du fichier: ${parseError.message}`,
        details: 'Vérifiez que le fichier est un Excel (.xlsx/.xls) ou CSV valide'
      });
    }
    
    // Process categories, distributions, tags, and segments
    const categoryNames = [...new Set(contacts.map(c => c._category_name).filter(Boolean))];
    const distributionNames = [...new Set(contacts.map(c => c._distribution_name).filter(Boolean))];
    
    // Extract all unique tags and segments
    const allTags = contacts.flatMap(c => c._tags || []).filter(Boolean);
    const allSegments = contacts.flatMap(c => c._segments || []).filter(Boolean);
    const uniqueTags = [...new Set(allTags)];
    const uniqueSegments = [...new Set(allSegments)];
    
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
    
    // Create tags if they don't exist
    const tagMap = {};
    for (const tagName of uniqueTags) {
      const [tag] = await Tag.findOrCreate({
        where: { nom: tagName },
        defaults: { nom: tagName }
      });
      tagMap[tagName] = tag.id;
    }
    
    // Create segments if they don't exist
    const segmentMap = {};
    for (const segmentName of uniqueSegments) {
      const [segment] = await Segment.findOrCreate({
        where: { nom: segmentName },
        defaults: { nom: segmentName, criteres: {} }
      });
      segmentMap[segmentName] = segment.id;
    }
    
    // Check for existing emails to avoid duplicates in database (or to update if requested)
    const existingEmails = await Contact.findAll({
      where: {
        email: contacts.map(c => c.email)
      },
      attributes: ['email']
    });
    
    const existingEmailSet = new Set(existingEmails.map(c => c.email.toLowerCase()));
    const updateExisting = (req.query.updateExisting === 'true') || (req.body && req.body.updateExisting === true);
    const newContacts = contacts.filter(c => !existingEmailSet.has(c.email.toLowerCase()));
    const contactsToUpdate = updateExisting ? contacts.filter(c => existingEmailSet.has(c.email.toLowerCase())) : [];
    
    // Map contacts to include category_id and distribution_id, and prepare tags/segments
    const processedContacts = newContacts.map(contact => {
      const processed = { ...contact };
      if (contact._category_name && categoryMap[contact._category_name]) {
        processed.category_id = categoryMap[contact._category_name];
      }
      if (contact._distribution_name && distributionMap[contact._distribution_name]) {
        processed.distribution_id = distributionMap[contact._distribution_name];
      }
      
      // Store tag and segment IDs for later association
      processed._tagIds = (contact._tags || []).map(tagName => tagMap[tagName]).filter(Boolean);
      processed._segmentIds = (contact._segments || []).map(segmentName => segmentMap[segmentName]).filter(Boolean);
      
      // Remove temporary fields
      delete processed._category_name;
      delete processed._distribution_name;
      delete processed._tags;
      delete processed._segments;
      return processed;
    });
    
    // Use BatchProcessor to handle large imports efficiently
    const optimalBatchSize = BatchProcessor.getOptimalBatchSize(processedContacts.length);
    const batchProcessor = new BatchProcessor(optimalBatchSize);
    
    console.log(`Using optimal batch size of ${optimalBatchSize} for ${processedContacts.length} contacts`);
    
    const created = await batchProcessor.processContacts(processedContacts, {
      Contact,
      Category,
      Distribution,
      Tag
    });
    
    // Optionally update existing contacts when updateExisting=true
    let updatedCount = 0;
    if (contactsToUpdate.length > 0) {
      for (const raw of contactsToUpdate) {
        const contact = await Contact.findOne({ where: { email: raw.email } });
        if (!contact) continue;
        const updates = {};
        if (raw.prenom) updates.prenom = raw.prenom;
        if (raw.nom) updates.nom = raw.nom;
        if (raw.telephone) updates.telephone = raw.telephone;
        if (raw.sexe) updates.sexe = raw.sexe;
        if (raw.ville) updates.ville = raw.ville;
        if (raw.entreprise) updates.entreprise = raw.entreprise;
        if (raw.statut) updates.statut = raw.statut;
        if (raw._category_name && categoryMap[raw._category_name]) updates.category_id = categoryMap[raw._category_name];
        if (raw._distribution_name && distributionMap[raw._distribution_name]) updates.distribution_id = distributionMap[raw._distribution_name];
        await contact.update(updates);
        // tags
        const tagIds = (raw._tags || []).map(n => tagMap[n]).filter(Boolean);
        if (tagIds.length) {
          const tagInstances = await Tag.findAll({ where: { id: tagIds } });
          await contact.addTags(tagInstances);
        }
        updatedCount += 1;
      }
    }
    
    res.json({ 
      message: `${created.length} contacts importés, ${updatedCount} mis à jour`,
      total_processed: contacts.length,
      contacts_created: created.length,
      duplicates_skipped: contacts.length - newContacts.length,
      contacts_updated: updatedCount,
      categories_created: categoryNames.length,
      distributions_created: distributionNames.length,
      tags_created: uniqueTags.length,
      segments_created: uniqueSegments.length,
      batches_processed: Math.ceil(processedContacts.length / 100),
      file_type: req.file.originalname.split('.').pop().toUpperCase(),
      import_time: new Date().toISOString()
    });
  } catch (err) {
    console.error('Import error:', err);
    res.status(500).json({ message: err.message });
  }
};
// Export CSV (supports optional filters: search, categoryId, distributionId)
exports.exportCsv = async (req, res) => {
  try {
    const { search, categoryId, distributionId, tags, segmentId } = req.query;

    const where = {};
    if (categoryId) where.category_id = categoryId;
    if (distributionId) where.distribution_id = distributionId;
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

    const contacts = await Contact.findAll({
      where,
      include: [
        { model: Category, as: 'category' },
        { model: Distribution, as: 'distribution' },
        { model: Tag, as: 'tags', through: { attributes: [] } }
      ],
      order: [['date_creation', 'DESC']]
    });
    
    const exportData = contacts.map(contact => ({
      Prenom: contact.prenom,
      Nom: contact.nom,
      Email: contact.email,
      Telephone: contact.telephone,
      Sexe: contact.sexe,
      Ville: contact.ville,
      Entreprise: contact.entreprise,
      Type: contact.type_client,
      Statut: contact.statut,
      Categorie: contact.category?.nom || '',
      Distribution: contact.distribution?.nom || '',
      Tags: (contact.tags || []).map(t => t.nom).join(', '),
      DateCreation: contact.date_creation
    }));
    const meta = {
      ExportedBy: req.user?.email || 'inconnu',
      ExportedAt: new Date().toISOString(),
      Filters: {
        search: search || '',
        categoryId: categoryId || '',
        distributionId: distributionId || '',
        tags: tags || '',
        segmentId: segmentId || ''
      }
    };
    const metaLines = [
      `# Exported By,${meta.ExportedBy}`,
      `# Exported At,${meta.ExportedAt}`,
      `# Filters,search=${meta.Filters.search};categoryId=${meta.Filters.categoryId};distributionId=${meta.Filters.distributionId};tags=${meta.Filters.tags};segmentId=${meta.Filters.segmentId}`,
      `# Columns: Prenom, Nom, Email, Telephone, Sexe, Ville, Entreprise, Type, Statut, Categorie, Distribution, Tags, DateCreation`
    ].join('\n');
    
    const csvBody = generateCsv(exportData);
    const csv = `${metaLines}\n${csvBody}`;
    res.header('Content-Type', 'text/csv');
    res.attachment(`contacts_${new Date().toISOString().slice(0,10)}.csv`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Export Excel avec feuille Meta et feuille Contacts formatée
exports.exportExcel = async (req, res) => {
  try {
    const { search, categoryId, distributionId, tags, segmentId } = req.query;

    const where = {};
    if (categoryId) where.category_id = categoryId;
    if (distributionId) where.distribution_id = distributionId;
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

    const contacts = await Contact.findAll({
      where,
      include: [
        { model: Category, as: 'category' },
        { model: Distribution, as: 'distribution' },
        { model: Tag, as: 'tags', through: { attributes: [] } }
      ],
      order: [['date_creation', 'DESC']]
    });

    const rows = contacts.map(c => ({
      Prenom: c.prenom,
      Nom: c.nom,
      Email: c.email,
      Telephone: c.telephone,
      Sexe: c.sexe,
      Ville: c.ville,
      Entreprise: c.entreprise,
      Type: c.type_client,
      Statut: c.statut,
      Categorie: c.category?.nom || '',
      Distribution: c.distribution?.nom || '',
      Tags: (c.tags || []).map(t => t.nom).join(', '),
      DateCreation: c.date_creation
    }));

    const XLSX = require('xlsx');
    const wb = XLSX.utils.book_new();

    // Meta sheet
    const metaData = [
      ['Exported By', req.user?.email || 'inconnu'],
      ['Exported At', new Date().toISOString()],
      ['Filters', `search=${search||''}; categoryId=${categoryId||''}; distributionId=${distributionId||''}; tags=${tags||''}; segmentId=${segmentId||''}`]
    ];
    const wsMeta = XLSX.utils.aoa_to_sheet(metaData);
    XLSX.utils.book_append_sheet(wb, wsMeta, 'Meta');

    // Contacts sheet
    const ws = XLSX.utils.json_to_sheet(rows, { header: [
      'Prenom','Nom','Email','Telephone','Sexe','Ville','Entreprise','Type','Statut','Categorie','Distribution','Tags','DateCreation'
    ]});
    // Column widths
    ws['!cols'] = [
      { wch: 14 }, { wch: 18 }, { wch: 28 }, { wch: 16 }, { wch: 10 }, { wch: 16 }, { wch: 18 },
      { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 22 }, { wch: 20 }
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Contacts');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.attachment(`contacts_${new Date().toISOString().slice(0,10)}.xlsx`);
    return res.send(buffer);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Export template for import
exports.exportTemplate = async (req, res) => {
  try {
    // Create a template with both French and English column structures
    const templateData = [
      {
        // French column names (preferred for your platform)
        'Prénom': 'Jean',
        'Nom': 'Dupont',
        'Email': 'jean.dupont@example.com',
        'Téléphone': '+33123456789',
        'Sexe': 'Homme',
        'Statut': 'client',
        'Ville': 'Paris',
        'Entreprise': 'ABC Corp',
        'Catégorie': 'Membres VIP',
        'Distribution': 'Agence France',
        'Tags': 'VIP, Golf, Paris'
      },
      {
        // English column names (also supported)
        'firstname': 'Marie',
        'lastname': 'Martin',
        'email': 'marie.martin@example.com',
        'telephone': '+32456789012',
        'sex': 'Femme',
        'status': 'prospect',
        'city': 'Bruxelles',
        'company': 'XYZ Ltd',
        'category': 'Mailing Agences',
        'distribution': 'Agence Belgique',
        'tags': 'Nouveau, Bruxelles'
      }
    ];
    
    const excelBuffer = generateExcel(templateData);
    res.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.attachment('template_contacts.xlsx');
    res.send(excelBuffer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}; 