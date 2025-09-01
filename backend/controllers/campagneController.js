const { CampagneEmail, Segment, Contact, Tag, StatistiqueCampagne, EnvoiEmail, Utilisateur, sequelize } = require('../models');
const { Op } = require('sequelize');
const emailService = require('../services/emailService');

// Validation helper
const validateCampagneData = (data) => {
  const errors = [];
  
  if (!data.titre || data.titre.trim().length < 3) {
    errors.push('Le titre doit contenir au moins 3 caractères');
  }
  
  if (!data.contenu_html || data.contenu_html.trim().length < 10) {
    errors.push('Le contenu HTML doit contenir au moins 10 caractères');
  }
  
  if (data.date_programmation && new Date(data.date_programmation) <= new Date()) {
    errors.push('La date de programmation doit être dans le futur');
  }
  
  if (data.limite_envois && (data.limite_envois < 1 || data.limite_envois > 100000)) {
    errors.push('La limite d\'envois doit être entre 1 et 100,000');
  }
  
  return errors;
};

// Récupérer toutes les campagnes avec pagination et filtres avancés
const getAll = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      statut, 
      type, 
      search, 
      date_debut, 
      date_fin,
      createur_id,
      priorite,
      sortBy = 'date_creation',
      sortOrder = 'DESC'
    } = req.query;
    
    const offset = (page - 1) * limit;
    
    let whereClause = { actif: true };
    
    // Filtres de base
    if (statut) whereClause.statut = statut;
    if (type) whereClause.type_campagne = type;
    if (createur_id) whereClause.createur_id = createur_id;
    if (priorite) whereClause.priorite = priorite;
    
    // Filtre de recherche
    if (search) {
      whereClause[Op.or] = [
        { titre: { [Op.like]: `%${search}%` } },
        { sujet: { [Op.like]: `%${search}%` } },
        { contenu_html: { [Op.like]: `%${search}%` } }
      ];
    }
    
    // Filtres de date
    if (date_debut || date_fin) {
      whereClause.date_creation = {};
      if (date_debut) whereClause.date_creation[Op.gte] = new Date(date_debut);
      if (date_fin) whereClause.date_creation[Op.lte] = new Date(date_fin);
    }

    // Validation du tri
    const allowedSortFields = ['date_creation', 'titre', 'statut', 'priorite', 'date_programmation'];
    const allowedSortOrders = ['ASC', 'DESC'];
    
    const finalSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'date_creation';
    const finalSortOrder = allowedSortOrders.includes(sortOrder.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';

    const { count, rows: campagnes } = await CampagneEmail.findAndCountAll({
      where: whereClause,
      include: [
        { 
          model: Utilisateur, 
          as: 'createur', 
          attributes: ['id', 'nom', 'email'] 
        },
        { 
          model: Segment, 
          as: 'segment', 
          attributes: ['id', 'nom'] 
        },
        {
          model: StatistiqueCampagne,
          as: 'statistiques',
          attributes: ['nb_envoyes', 'nb_ouverts', 'nb_clics', 'nb_desabonnements']
        }
      ],
      order: [[finalSortBy, finalSortOrder]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    // Calculer les statistiques globales
    const statsGlobales = await CampagneEmail.findAll({
      where: { actif: true },
      attributes: [
        'statut',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: ['statut']
    });

    res.json({
      data: campagnes,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / limit),
      statsGlobales: statsGlobales.reduce((acc, stat) => {
        acc[stat.statut] = parseInt(stat.dataValues.count);
        return acc;
      }, {}),
      filters: {
        statut,
        type,
        search,
        date_debut,
        date_fin,
        createur_id,
        priorite
      }
    });
  } catch (error) {
    console.error('Erreur getAll campagnes:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la récupération des campagnes', 
      error: error.message 
    });
  }
};

// Récupérer une campagne par ID avec toutes les informations détaillées
const getOne = async (req, res) => {
  try {
    const { id } = req.params;
    
    const campagne = await CampagneEmail.findByPk(id, {
      include: [
        { 
          model: Utilisateur, 
          as: 'createur', 
          attributes: ['id', 'nom', 'email'] 
        },
        { 
          model: Segment, 
          as: 'segment' 
        },
        { 
          model: StatistiqueCampagne, 
          as: 'statistiques' 
        },
        { 
          model: EnvoiEmail, 
          as: 'envois', 
          attributes: ['id', 'statut', 'date_envoi', 'message_erreur', 'date_ouverture', 'date_clic'],
          include: [
            {
              model: Contact,
              as: 'contact',
              attributes: ['id', 'email', 'nom', 'prenom']
            }
          ]
        }
      ]
    });

    if (!campagne) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    // Calculer les statistiques en temps réel
    const statsEnTempsReel = {
      total_envois: campagne.envois?.length || 0,
      envoyes: campagne.envois?.filter(e => e.statut === 'envoyé').length || 0,
      erreurs: campagne.envois?.filter(e => e.statut === 'erreur').length || 0,
      ouverts: campagne.envois?.filter(e => e.date_ouverture).length || 0,
      clics: campagne.envois?.filter(e => e.date_clic).length || 0,
      taux_ouverture: 0,
      taux_clic: 0
    };

    if (statsEnTempsReel.total_envois > 0) {
      statsEnTempsReel.taux_ouverture = (statsEnTempsReel.ouverts / statsEnTempsReel.total_envois * 100).toFixed(2);
      statsEnTempsReel.taux_clic = (statsEnTempsReel.clics / statsEnTempsReel.total_envois * 100).toFixed(2);
    }

    res.json({
      ...campagne.toJSON(),
      stats_en_temps_reel: statsEnTempsReel
    });
  } catch (error) {
    console.error('Erreur getOne campagne:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la récupération de la campagne', 
      error: error.message 
    });
  }
};

// Créer une nouvelle campagne avec validation avancée
const create = async (req, res) => {
  try {
    const {
      titre, sujet, contenu_html, contenu_texte, type_campagne,
      date_programmation, segment_id, tags_ids, contacts_ids,
      parametres, priorite, limite_envois, test_ab
    } = req.body;

    // Validation des données
    const validationErrors = validateCampagneData(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ 
        message: 'Données invalides',
        errors: validationErrors
      });
    }

    // Vérifier que l'utilisateur a les permissions
    if (req.user.role !== 'admin' && priorite === 'urgente') {
      return res.status(403).json({ 
        message: 'Seuls les administrateurs peuvent créer des campagnes urgentes' 
      });
    }

    // Créer la campagne
    const campagne = await CampagneEmail.create({
      titre: titre.trim(),
      sujet: sujet?.trim() || titre.trim(),
      contenu_html: contenu_html.trim(),
      contenu_texte: contenu_texte?.trim(),
      type_campagne: type_campagne || 'newsletter',
      date_programmation: date_programmation ? new Date(date_programmation) : null,
      segment_id,
      tags_ids: tags_ids || [],
      contacts_ids: contacts_ids || [],
      parametres: {
        ...parametres,
        test_ab: test_ab || false,
        version: 'A',
        created_at: new Date().toISOString()
      },
      priorite: priorite || 'normale',
      limite_envois,
      createur_id: req.user.id,
      date_creation: new Date(),
      statut: 'brouillon'
    });

    // Créer les statistiques initiales
    await StatistiqueCampagne.create({
      campagne_id: campagne.id,
      nb_envoyes: 0,
      nb_ouverts: 0,
      nb_clics: 0,
      nb_desabonnements: 0,
      nb_bounces: 0,
      nb_spam: 0
    });

    // Récupérer la campagne créée avec les associations
    const campagneCreee = await CampagneEmail.findByPk(campagne.id, {
      include: [
        { 
          model: Utilisateur, 
          as: 'createur', 
          attributes: ['id', 'nom', 'email'] 
        },
        { 
          model: Segment, 
          as: 'segment' 
        },
        {
          model: StatistiqueCampagne,
          as: 'statistiques'
        }
      ]
    });

    res.status(201).json({
      message: 'Campagne créée avec succès',
      campagne: campagneCreee
    });
  } catch (error) {
    console.error('Erreur create campagne:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la création de la campagne', 
      error: error.message 
    });
  }
};

// Mettre à jour une campagne avec validation
const update = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const campagne = await CampagneEmail.findByPk(id);
    if (!campagne) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    // Vérifier les permissions
    if (campagne.createur_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ 
        message: 'Vous n\'avez pas les permissions pour modifier cette campagne' 
      });
    }

    // Vérifier que la campagne peut être modifiée
    if (['en_cours', 'envoyée'].includes(campagne.statut)) {
      return res.status(400).json({ 
        message: 'Impossible de modifier une campagne en cours d\'envoi ou déjà envoyée' 
      });
    }

    // Validation des données de mise à jour
    if (updateData.titre || updateData.contenu_html) {
      const validationData = {
        titre: updateData.titre || campagne.titre,
        contenu_html: updateData.contenu_html || campagne.contenu_html,
        date_programmation: updateData.date_programmation || campagne.date_programmation
      };
      
      const validationErrors = validateCampagneData(validationData);
      if (validationErrors.length > 0) {
        return res.status(400).json({ 
          message: 'Données invalides',
          errors: validationErrors
        });
      }
    }

    // Si on change le statut vers programmée, vérifier qu'on a une date
    if (updateData.statut === 'programmée' && !updateData.date_programmation && !campagne.date_programmation) {
      return res.status(400).json({ 
        message: 'Une date de programmation est requise pour programmer une campagne' 
      });
    }

    // Mettre à jour
    await campagne.update(updateData);
    
    // Récupérer la campagne mise à jour avec les associations
    const campagneMiseAJour = await CampagneEmail.findByPk(id, {
      include: [
        { 
          model: Utilisateur, 
          as: 'createur', 
          attributes: ['id', 'nom', 'email'] 
        },
        { 
          model: Segment, 
          as: 'segment' 
        },
        {
          model: StatistiqueCampagne,
          as: 'statistiques'
        }
      ]
    });

    res.json({
      message: 'Campagne mise à jour avec succès',
      campagne: campagneMiseAJour
    });
  } catch (error) {
    console.error('Erreur update campagne:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la mise à jour de la campagne', 
      error: error.message 
    });
  }
};

// Supprimer une campagne
const remove = async (req, res) => {
  try {
    const { id } = req.params;
    
    const campagne = await CampagneEmail.findByPk(id);
    if (!campagne) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    // Vérifier que la campagne peut être supprimée
    if (['en_cours', 'envoyée'].includes(campagne.statut)) {
      return res.status(400).json({ 
        message: 'Impossible de supprimer une campagne en cours d\'envoi ou déjà envoyée' 
      });
    }

    // Soft delete
    await campagne.update({ actif: false });
    res.json({ message: 'Campagne supprimée avec succès' });
  } catch (error) {
    console.error('Erreur remove campagne:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// Programmer l'envoi d'une campagne
const programmer = async (req, res) => {
  try {
    const { id } = req.params;
    const { date_programmation } = req.body;

    if (!date_programmation) {
      return res.status(400).json({ 
        message: 'La date de programmation est requise' 
      });
    }

    const campagne = await CampagneEmail.findByPk(id);
    if (!campagne) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    if (campagne.statut !== 'brouillon') {
      return res.status(400).json({ 
        message: 'Seules les campagnes en brouillon peuvent être programmées' 
      });
    }

    // Vérifier que la date est dans le futur
    if (new Date(date_programmation) <= new Date()) {
      return res.status(400).json({ 
        message: 'La date de programmation doit être dans le futur' 
      });
    }

    await campagne.update({
      statut: 'programmée',
      date_programmation: new Date(date_programmation)
    });

    res.json({ 
      message: 'Campagne programmée avec succès', 
      campagne: await CampagneEmail.findByPk(id, {
        include: [
          { model: Utilisateur, as: 'createur', attributes: ['id', 'nom', 'email'] },
          { model: Segment, as: 'segment' }
        ]
      })
    });
  } catch (error) {
    console.error('Erreur programmer campagne:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// Annuler une campagne programmée
const annuler = async (req, res) => {
  try {
    const { id } = req.params;

    const campagne = await CampagneEmail.findByPk(id);
    if (!campagne) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    if (campagne.statut !== 'programmée') {
      return res.status(400).json({ 
        message: 'Seules les campagnes programmées peuvent être annulées' 
      });
    }

    await campagne.update({
      statut: 'brouillon',
      date_programmation: null
    });

    res.json({ 
      message: 'Campagne annulée avec succès', 
      campagne: await CampagneEmail.findByPk(id, {
        include: [
          { model: Utilisateur, as: 'createur', attributes: ['id', 'nom', 'email'] },
          { model: Segment, as: 'segment' }
        ]
      })
    });
  } catch (error) {
    console.error('Erreur annuler campagne:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// Envoyer une campagne immédiatement
const envoyer = async (req, res) => {
  try {
    const { id } = req.params;

    const campagne = await CampagneEmail.findByPk(id);
    if (!campagne) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    if (campagne.statut !== 'brouillon' && campagne.statut !== 'programmée') {
      return res.status(400).json({ 
        message: 'Seules les campagnes en brouillon ou programmées peuvent être envoyées' 
      });
    }

    // Mettre la campagne en statut programmée si elle était en brouillon
    if (campagne.statut === 'brouillon') {
      await campagne.update({
        statut: 'programmée',
        date_programmation: new Date()
      });
    }

    // Lancer l'envoi en arrière-plan
    emailService.envoyerCampagne(id)
      .then(result => {
        console.log('Campagne envoyée avec succès:', result);
      })
      .catch(error => {
        console.error('Erreur lors de l\'envoi de la campagne:', error);
      });

    res.json({ 
      message: 'Envoi de la campagne lancé avec succès',
      campagne: await CampagneEmail.findByPk(id, {
        include: [
          { model: Utilisateur, as: 'createur', attributes: ['id', 'nom', 'email'] },
          { model: Segment, as: 'segment' }
        ]
      })
    });
  } catch (error) {
    console.error('Erreur envoyer campagne:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// Envoyer un email de test
const envoyerTest = async (req, res) => {
  try {
    const { id } = req.params;
    const { email_test } = req.body;

    if (!email_test) {
      return res.status(400).json({ 
        message: 'L\'email de test est requis' 
      });
    }

    const campagne = await CampagneEmail.findByPk(id);
    if (!campagne) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    const result = await emailService.envoyerTest(email_test, campagne);
    res.json({ 
      message: 'Email de test envoyé avec succès',
      messageId: result.messageId
    });
  } catch (error) {
    console.error('Erreur envoi test:', error);
    res.status(500).json({ 
      message: 'Erreur lors de l\'envoi du test', 
      error: error.message 
    });
  }
};

// Calculer le nombre de destinataires
const calculerDestinataires = async (req, res) => {
  try {
    const { segment_id, tags_ids, contacts_ids } = req.body;
    
    let whereClause = { actif: true };
    let contacts = [];

    if (segment_id) {
      const segment = await Segment.findByPk(segment_id);
      if (segment && segment.criteres) {
        let criteres = segment.criteres;
        if (typeof criteres === 'string') {
          criteres = JSON.parse(criteres);
        }
        
        // Appliquer les critères du segment
        Object.keys(criteres).forEach(key => {
          if (criteres[key] !== '' && criteres[key] !== null) {
            if (key === 'handicap_min' || key === 'handicap_max') {
              // Gérer les ranges de handicap
              if (key === 'handicap_min') {
                whereClause.handicap = { [Op.gte]: criteres[key] };
              } else if (key === 'handicap_max') {
                whereClause.handicap = { ...whereClause.handicap, [Op.lte]: criteres[key] };
              }
            } else {
              whereClause[key] = criteres[key];
            }
          }
        });
      }
    }

    if (tags_ids && tags_ids.length > 0) {
      // Filtrer par tags
      const contactsWithTags = await Contact.findAll({
        include: [{
          model: Tag,
          where: { id: { [Op.in]: tags_ids } },
          through: { attributes: [] }
        }],
        where: whereClause
      });
      contacts = contactsWithTags;
    } else {
      contacts = await Contact.findAll({ where: whereClause });
    }

    if (contacts_ids && contacts_ids.length > 0) {
      // Ajouter les contacts spécifiques
      const contactsSpecifiques = await Contact.findAll({
        where: { id: { [Op.in]: contacts_ids } }
      });
      contacts = [...new Set([...contacts, ...contactsSpecifiques])];
    }

    res.json({ 
      nombre_destinataires: contacts.length,
      contacts: contacts.map(c => ({ 
        id: c.id, 
        email: c.email, 
        nom: c.nom, 
        prenom: c.prenom,
        handicap: c.handicap,
        ville: c.ville,
        type_client: c.type_client
      }))
    });
  } catch (error) {
    console.error('Erreur calculer destinataires:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// Récupérer les statistiques d'une campagne avec analyses avancées
const getStatistiques = async (req, res) => {
  try {
    const { id } = req.params;
    
    const campagne = await CampagneEmail.findByPk(id);
    if (!campagne) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    const statistiques = await StatistiqueCampagne.findOne({
      where: { campagne_id: id }
    });

    // Récupérer les statistiques des envois avec plus de détails
    const envois = await EnvoiEmail.findAll({
      where: { campagne_id: id },
      attributes: [
        'statut', 
        'date_envoi', 
        'date_ouverture', 
        'date_clic',
        'ip_ouverture',
        'user_agent_ouverture',
        'pays_ouverture',
        'ville_ouverture'
      ],
      include: [
        {
          model: Contact,
          as: 'contact',
          attributes: ['id', 'email', 'nom', 'prenom', 'ville', 'handicap', 'type_client']
        }
      ]
    });

    // Calculer les statistiques en temps réel
    const statsEnTempsReel = {
      total: envois.length,
      envoyes: envois.filter(e => e.statut === 'envoyé').length,
      erreurs: envois.filter(e => e.statut === 'erreur').length,
      ouverts: envois.filter(e => e.date_ouverture).length,
      clics: envois.filter(e => e.date_clic).length,
      taux_ouverture: envois.length > 0 ? 
        (envois.filter(e => e.date_ouverture).length / envois.length * 100).toFixed(2) : 0,
      taux_clic: envois.length > 0 ? 
        (envois.filter(e => e.date_clic).length / envois.length * 100).toFixed(2) : 0
    };

    // Analyses géographiques
    const analysesGeo = envois
      .filter(e => e.pays_ouverture)
      .reduce((acc, e) => {
        const pays = e.pays_ouverture;
        if (!acc[pays]) acc[pays] = { ouverts: 0, total: 0 };
        acc[pays].ouverts++;
        acc[pays].total++;
        return acc;
      }, {});

    // Analyses par type de client
    const analysesClient = envois
      .filter(e => e.contact && e.contact.type_client)
      .reduce((acc, e) => {
        const type = e.contact.type_client;
        if (!acc[type]) acc[type] = { ouverts: 0, total: 0 };
        if (e.date_ouverture) acc[type].ouverts++;
        acc[type].total++;
        return acc;
      }, {});

    // Analyses temporelles (ouvertures par heure)
    const ouverturesParHeure = envois
      .filter(e => e.date_ouverture)
      .reduce((acc, e) => {
        const heure = new Date(e.date_ouverture).getHours();
        acc[heure] = (acc[heure] || 0) + 1;
        return acc;
      }, {});

    res.json({
      campagne: {
        id: campagne.id,
        titre: campagne.titre,
        statut: campagne.statut,
        date_envoi: campagne.date_envoi,
        nb_envoyes: campagne.nb_envoyes,
        nb_erreurs: campagne.nb_erreurs,
        type_campagne: campagne.type_campagne,
        priorite: campagne.priorite
      },
      statistiques: statistiques || {},
      stats_en_temps_reel: statsEnTempsReel,
      analyses_avancees: {
        geographiques: analysesGeo,
        par_type_client: analysesClient,
        ouvertures_par_heure: ouverturesParHeure
      },
      envois: envois.slice(0, 100) // Limiter à 100 pour éviter les réponses trop lourdes
    });
  } catch (error) {
    console.error('Erreur getStatistiques:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la récupération des statistiques', 
      error: error.message 
    });
  }
};

// Nouvelle fonction : Dupliquer une campagne
const dupliquer = async (req, res) => {
  try {
    const { id } = req.params;
    const { nouveau_titre, date_programmation } = req.body;
    
    const campagneOriginale = await CampagneEmail.findByPk(id);
    if (!campagneOriginale) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    // Créer une copie de la campagne
    const campagneDupliquee = await CampagneEmail.create({
      titre: nouveau_titre || `${campagneOriginale.titre} (Copie)`,
      sujet: campagneOriginale.sujet,
      contenu_html: campagneOriginale.contenu_html,
      contenu_texte: campagneOriginale.contenu_texte,
      type_campagne: campagneOriginale.type_campagne,
      priorite: campagneOriginale.priorite,
      segment_id: campagneOriginale.segment_id,
      tags_ids: campagneOriginale.tags_ids,
      contacts_ids: campagneOriginale.contacts_ids,
      parametres: {
        ...campagneOriginale.parametres,
        campagne_originale_id: campagneOriginale.id,
        dupliquee_le: new Date().toISOString()
      },
      createur_id: req.user.id,
      date_creation: new Date(),
      statut: 'brouillon',
      date_programmation: date_programmation ? new Date(date_programmation) : null
    });

    // Créer les statistiques initiales
    await StatistiqueCampagne.create({
      campagne_id: campagneDupliquee.id,
      nb_envoyes: 0,
      nb_ouverts: 0,
      nb_clics: 0,
      nb_desabonnements: 0,
      nb_bounces: 0,
      nb_spam: 0
    });

    res.status(201).json({
      message: 'Campagne dupliquée avec succès',
      campagne: await CampagneEmail.findByPk(campagneDupliquee.id, {
        include: [
          { model: Utilisateur, as: 'createur', attributes: ['id', 'nom', 'email'] },
          { model: Segment, as: 'segment' },
          { model: StatistiqueCampagne, as: 'statistiques' }
        ]
      })
    });
  } catch (error) {
    console.error('Erreur dupliquer campagne:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la duplication de la campagne', 
      error: error.message 
    });
  }
};

// Nouvelle fonction : Obtenir les performances par période
const getPerformancesParPeriode = async (req, res) => {
  try {
    const { id } = req.params;
    const { periode = '7j' } = req.query; // 7j, 30j, 90j, 1an
    
    const campagne = await CampagneEmail.findByPk(id);
    if (!campagne) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    let dateDebut;
    const maintenant = new Date();
    
    switch (periode) {
      case '7j':
        dateDebut = new Date(maintenant.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30j':
        dateDebut = new Date(maintenant.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90j':
        dateDebut = new Date(maintenant.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case '1an':
        dateDebut = new Date(maintenant.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        dateDebut = new Date(maintenant.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // Récupérer les envois de la période
    const envois = await EnvoiEmail.findAll({
      where: {
        campagne_id: id,
        date_envoi: { [Op.gte]: dateDebut }
      },
      attributes: [
        'date_envoi',
        'date_ouverture',
        'date_clic',
        'statut'
      ]
    });

    // Grouper par jour
    const performancesParJour = {};
    envois.forEach(envoi => {
      const jour = new Date(envoi.date_envoi).toISOString().split('T')[0];
      if (!performancesParJour[jour]) {
        performancesParJour[jour] = {
          envoyes: 0,
          ouverts: 0,
          clics: 0,
          erreurs: 0
        };
      }
      
      performancesParJour[jour].envoyes++;
      if (envoi.date_ouverture) performancesParJour[jour].ouverts++;
      if (envoi.date_clic) performancesParJour[jour].clics++;
      if (envoi.statut === 'erreur') performancesParJour[jour].erreurs++;
    });

    // Convertir en tableau pour les graphiques
    const donneesGraphique = Object.keys(performancesParJour).map(jour => ({
      date: jour,
      ...performancesParJour[jour],
      taux_ouverture: performancesParJour[jour].envoyes > 0 ? 
        (performancesParJour[jour].ouverts / performancesParJour[jour].envoyes * 100).toFixed(2) : 0,
      taux_clic: performancesParJour[jour].envoyes > 0 ? 
        (performancesParJour[jour].clics / performancesParJour[jour].envoyes * 100).toFixed(2) : 0
    }));

    res.json({
      campagne_id: id,
      periode,
      date_debut: dateDebut,
      date_fin: maintenant,
      performances: donneesGraphique,
      total: {
        envoyes: envois.length,
        ouverts: envois.filter(e => e.date_ouverture).length,
        clics: envois.filter(e => e.date_clic).length,
        erreurs: envois.filter(e => e.statut === 'erreur').length
      }
    });
  } catch (error) {
    console.error('Erreur getPerformancesParPeriode:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la récupération des performances', 
      error: error.message 
    });
  }
};

module.exports = {
  getAll,
  getOne,
  create,
  update,
  remove,
  programmer,
  annuler,
  envoyer,
  envoyerTest,
  calculerDestinataires,
  getStatistiques,
  dupliquer,
  getPerformancesParPeriode
};
