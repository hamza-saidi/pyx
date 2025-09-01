const nodemailer = require('nodemailer');
const { CampagneEmail, Contact, EnvoiEmail, StatistiqueCampagne } = require('../models');
const { Op } = require('sequelize');
const emailConfig = require('../config/email');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initTransporter();
  }

  async initTransporter() {
    try {
      if ((process.env.NODE_ENV || 'development') === 'development') {
        // Mode développement : utiliser MailHog ou configuration locale
        this.transporter = nodemailer.createTransport(emailConfig.development);
        console.log('Mode développement: emails seront capturés localement');
      } else {
        // Mode production : utiliser la configuration SMTP
        this.transporter = nodemailer.createTransport(emailConfig.smtp);
        
        // Vérifier la connexion
        await this.transporter.verify();
        console.log('Service email initialisé avec succès');
      }
    } catch (error) {
      console.error('Erreur lors de l\'initialisation du service email:', error);
      throw new Error('Impossible d\'initialiser le service email');
    }
  }

  async envoyerCampagne(campagneId) {
    try {
      const campagne = await CampagneEmail.findByPk(campagneId, {
        include: [
          { model: StatistiqueCampagne, as: 'statistiques' }
        ]
      });

      if (!campagne) {
        throw new Error('Campagne non trouvée');
      }

      if (campagne.statut !== 'programmée') {
        throw new Error('La campagne doit être programmée pour être envoyée');
      }

      // Mettre à jour le statut
      await campagne.update({ statut: 'en_cours', date_envoi: new Date() });

      // Récupérer les destinataires
      const destinataires = await this.getDestinataires(campagne);
      
      if (destinataires.length === 0) {
        await campagne.update({ statut: 'erreur' });
        throw new Error('Aucun destinataire trouvé pour cette campagne');
      }

      // Créer les enregistrements d'envoi
      const envois = await this.creerEnvois(campagne, destinataires);

      // Envoyer les emails avec limitation de débit
      let nbEnvoyes = 0;
      let nbErreurs = 0;
      const batchSize = emailConfig.limits.emailsPerSecond;
      const delayBetweenBatches = 1000; // 1 seconde

      for (let i = 0; i < envois.length; i += batchSize) {
        const batch = envois.slice(i, i + batchSize);
        
        // Envoyer le lot d'emails en parallèle
        const promises = batch.map(envoi => this.envoyerEmailAvecRetry(campagne, envoi));
        const results = await Promise.allSettled(promises);
        
        // Compter les résultats
        results.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            nbEnvoyes++;
          } else {
            nbErreurs++;
            console.error(`Erreur envoi email ${batch[index].email_destinataire}:`, result.reason);
          }
        });

        // Pause entre les lots pour respecter la limitation de débit
        if (i + batchSize < envois.length) {
          await this.delay(delayBetweenBatches);
        }
      }

      // Mettre à jour la campagne
      await campagne.update({
        statut: 'envoyée',
        nb_envoyes: nbEnvoyes,
        nb_erreurs: nbErreurs
      });

      // Mettre à jour ou créer les statistiques
      await this.mettreAJourStatistiques(campagne, nbEnvoyes, nbErreurs);

      return {
        success: true,
        nbEnvoyes,
        nbErreurs,
        message: `Campagne envoyée: ${nbEnvoyes} emails, ${nbErreurs} erreurs`
      };

    } catch (error) {
      console.error('Erreur lors de l\'envoi de la campagne:', error);
      
      // Remettre la campagne en statut programmée en cas d'erreur
      try {
        await CampagneEmail.update(
          { statut: 'programmée' },
          { where: { id: campagneId } }
        );
      } catch (updateError) {
        console.error('Erreur lors de la remise en statut programmée:', updateError);
      }

      throw error;
    }
  }

  async envoyerEmailAvecRetry(campagne, envoi, retryCount = 0) {
    try {
      const result = await this.envoyerEmail(campagne, envoi);
      await envoi.update({ 
        statut: 'envoyé', 
        date_envoi: new Date() 
      });
      return result;
    } catch (error) {
      if (retryCount < emailConfig.limits.maxRetries) {
        // Attendre avant de réessayer
        await this.delay(emailConfig.limits.retryDelay);
        return this.envoyerEmailAvecRetry(campagne, envoi, retryCount + 1);
      } else {
        // Échec définitif
        await envoi.update({ 
          statut: 'erreur', 
          message_erreur: error.message 
        });
        throw error;
      }
    }
  }

  async getDestinataires(campagne) {
    let contacts = [];

    // Récupérer les contacts du segment
    if (campagne.segment_id) {
      const segment = await require('../models').Segment.findByPk(campagne.segment_id);
      if (segment && segment.criteres) {
        let criteres = segment.criteres;
        if (typeof criteres === 'string') {
          criteres = JSON.parse(criteres);
        }
        
        let whereClause = { actif: true };
        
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

        contacts = await Contact.findAll({ where: whereClause });
      }
    }

    // Ajouter les contacts spécifiques
    if (campagne.contacts_ids && campagne.contacts_ids.length > 0) {
      const contactsSpecifiques = await Contact.findAll({
        where: { 
          id: { [Op.in]: campagne.contacts_ids },
          actif: true 
        }
      });
      contacts = [...new Set([...contacts, ...contactsSpecifiques])];
    }

    // Filtrer par tags si spécifiés
    if (campagne.tags_ids && campagne.tags_ids.length > 0) {
      const contactsWithTags = await Contact.findAll({
        include: [{
          model: require('../models').Tag,
          where: { id: { [Op.in]: campagne.tags_ids } },
          through: { attributes: [] }
        }],
        where: { actif: true }
      });
      
      if (contacts.length > 0) {
        // Intersection des contacts du segment et des tags
        const contactIds = contacts.map(c => c.id);
        contacts = contactsWithTags.filter(c => contactIds.includes(c.id));
      } else {
        contacts = contactsWithTags;
      }
    }

    // Appliquer la limite d'envois
    if (campagne.limite_envois && contacts.length > campagne.limite_envois) {
      contacts = contacts.slice(0, campagne.limite_envois);
    }

    return contacts;
  }

  async creerEnvois(campagne, destinataires) {
    const envois = [];

    for (const contact of destinataires) {
      const envoi = await EnvoiEmail.create({
        campagne_id: campagne.id,
        contact_id: contact.id,
        email_destinataire: contact.email,
        statut: 'en_attente',
        token_tracking: this.genererTokenTracking(),
        actif: true
      });
      envois.push(envoi);
    }

    return envois;
  }

  async envoyerEmail(campagne, envoi) {
    const mailOptions = {
      from: emailConfig.from,
      to: envoi.email_destinataire,
      subject: campagne.sujet,
      html: this.personnaliserContenu(campagne.contenu_html, envoi),
      text: campagne.contenu_texte || this.htmlToText(campagne.contenu_html),
      headers: {
        ...emailConfig.headers,
        'X-Campaign-ID': campagne.id,
        'X-Contact-ID': envoi.contact_id,
        'X-Tracking-Token': envoi.token_tracking
      }
    };

    return this.transporter.sendMail(mailOptions);
  }

  personnaliserContenu(contenu, envoi) {
    // Remplacer les variables de personnalisation
    return contenu
      .replace(/\{\{email\}\}/g, envoi.email_destinataire)
      .replace(/\{\{tracking_token\}\}/g, envoi.token_tracking)
      .replace(/\{\{unsubscribe_link\}\}/g, `${emailConfig.templates.unsubscribeUrl}?token=${envoi.token_tracking}`)
      .replace(/\{\{tracking_pixel\}\}/g, `<img src="${emailConfig.templates.trackingPixelUrl}?token=${envoi.token_tracking}" width="1" height="1" style="display:none;" />`);
  }

  htmlToText(html) {
    // Conversion simple HTML vers texte
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .trim();
  }

  genererTokenTracking() {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  async mettreAJourStatistiques(campagne, nbEnvoyes, nbErreurs) {
    try {
      const [statistiques, created] = await StatistiqueCampagne.findOrCreate({
        where: { campagne_id: campagne.id },
        defaults: {
          campagne_id: campagne.id,
          nb_envoyes: 0,
          nb_ouverts: 0,
          nb_clics: 0,
          nb_desabonnements: 0,
          nb_bounces: 0,
          nb_spam: 0
        }
      });

      if (!created) {
        await statistiques.update({
          nb_envoyes: statistiques.nb_envoyes + nbEnvoyes
        });
      } else {
        await statistiques.update({
          nb_envoyes: nbEnvoyes
        });
      }
    } catch (error) {
      console.error('Erreur lors de la mise à jour des statistiques:', error);
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async envoyerTest(email, campagne) {
    try {
      const mailOptions = {
        from: emailConfig.from,
        to: email,
        subject: `[TEST] ${campagne.sujet}`,
        html: campagne.contenu_html,
        text: campagne.contenu_texte || this.htmlToText(campagne.contenu_html),
        headers: {
          ...emailConfig.headers,
          'X-Test': 'true'
        }
      };

      const result = await this.transporter.sendMail(mailOptions);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      throw new Error(`Erreur envoi test: ${error.message}`);
    }
  }

  // Méthode pour vérifier la santé du service
  async checkHealth() {
    try {
      if (this.transporter) {
        await this.transporter.verify();
        return { status: 'healthy', message: 'Service email opérationnel' };
      } else {
        return { status: 'unhealthy', message: 'Transporteur email non initialisé' };
      }
    } catch (error) {
      return { status: 'unhealthy', message: `Erreur de connexion: ${error.message}` };
    }
  }
}

module.exports = new EmailService();
