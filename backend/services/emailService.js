const nodemailer = require('nodemailer');
const fetch = (...args) => import('node-fetch').then(module => module.default(...args));
const { ClientSecretCredential } = require('@azure/identity');
const { Client } = require('@microsoft/microsoft-graph-client');
const { CampagneEmail, Contact, EnvoiEmail, StatistiqueCampagne, sequelize } = require('../models');
const { Op } = require('sequelize');
const emailConfig = require('../config/email');

class EmailService {
  constructor() {
    this.transporter = null;
    this.graphClient = null;
    this.initTransporter();
  }

  async initTransporter() {
    try {
      const provider = emailConfig.provider || 'smtp';
      const nodeEnv = (process.env.NODE_ENV || 'development');

      if (provider === 'graph') {
        const { tenantId, clientId, clientSecret } = emailConfig.graph || {};
        if (!tenantId || !clientId || !clientSecret) {
          throw new Error('Configuration Graph incomplète: GRAPH_TENANT_ID, GRAPH_CLIENT_ID, GRAPH_CLIENT_SECRET requis');
        }

        const credential = new ClientSecretCredential(tenantId, clientId, clientSecret);
        this.graphClient = Client.initWithMiddleware({
          authProvider: {
            getAccessToken: async () => {
              const token = await credential.getToken('https://graph.microsoft.com/.default');
              return token.token;
            }
          }
        });
        console.log(`Service email initialisé via Microsoft Graph (${nodeEnv})`);
      } else {
        const hasSmtpCreds = !!(process.env.SMTP_USER || (emailConfig.smtp && emailConfig.smtp.auth && emailConfig.smtp.auth.user));
        if (hasSmtpCreds) {
          this.transporter = nodemailer.createTransport(emailConfig.smtp);
          await this.transporter.verify();
          console.log(`Service email initialisé via SMTP (${nodeEnv})`);
        } else {
          // Fallback développement: MailHog/serveur local
          this.transporter = nodemailer.createTransport(emailConfig.development);
          console.log('Mode développement: emails capturés localement (MailHog)');
        }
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

      // Mettre à jour les statistiques en temps réel
      await this.mettreAJourStatistiquesTempsReel(campagne.id);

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
      try {
        console.log(`[MAIL][OK] campagne=${campagne.id} envoi=${envoi.id} to=${envoi.email_destinataire} provider=${emailConfig.provider || 'smtp'} result=${result?.messageId || result?.success || 'ok'}`);
      } catch {}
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
        try {
          console.error(`[MAIL][ERR] campagne=${campagne.id} envoi=${envoi.id} to=${envoi.email_destinataire} provider=${emailConfig.provider || 'smtp'} error=${error.message}`);
        } catch {}
        throw error;
      }
    }
  }

  async getDestinataires(campagne) {
    let contacts = [];

    // Prendre en compte les paramètres d'audience stockés en base
    const audience = campagne.parametres?.audience;
    const audienceCategoryId = campagne.parametres?.category_id || campagne.parametres?.category_id_fallback;
    const audienceDistributionId = campagne.parametres?.distribution_id || campagne.parametres?.distribution_id_fallback;
    const audienceWhere = campagne.parametres?.where;

    let baseWhere = { actif: true };
    if (audience === 'all') {
      return await Contact.findAll({ where: baseWhere });
    }
    if (audience === 'category' && audienceCategoryId) {
      return await Contact.findAll({ where: { ...baseWhere, category_id: audienceCategoryId } });
    }
    if (audience === 'distribution' && audienceDistributionId) {
      return await Contact.findAll({ where: { ...baseWhere, distribution_id: audienceDistributionId } });
    }
    if (audience === 'custom' && audienceWhere && typeof audienceWhere === 'object') {
      baseWhere = { ...baseWhere, ...audienceWhere };
    }

    // Normaliser les paramètres potentiellement sérialisés
    const contactsIds = Array.isArray(campagne.contacts_ids)
      ? campagne.contacts_ids
      : (typeof campagne.contacts_ids === 'string'
          ? (() => { try { return JSON.parse(campagne.contacts_ids) || []; } catch { return []; } })()
          : []);
    const tagsIds = Array.isArray(campagne.tags_ids)
      ? campagne.tags_ids
      : (typeof campagne.tags_ids === 'string'
          ? (() => { try { return JSON.parse(campagne.tags_ids) || []; } catch { return []; } })()
          : []);

    // Récupérer les contacts du segment
    if (campagne.segment_id) {
      const segment = await require('../models').Segment.findByPk(campagne.segment_id);
      if (segment && segment.criteres) {
        let criteres = segment.criteres;
        if (typeof criteres === 'string') {
          criteres = JSON.parse(criteres);
        }
        
        let whereClause = { ...baseWhere };
        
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
    if (contactsIds && contactsIds.length > 0) {
      const contactsSpecifiques = await Contact.findAll({
        where: { 
          id: { [Op.in]: contactsIds },
          actif: true 
        }
      });
      contacts = [...new Set([...contacts, ...contactsSpecifiques])];
    }

    // Filtrer par tags si spécifiés
    if (tagsIds && tagsIds.length > 0) {
      const contactsWithTags = await Contact.findAll({
        include: [{
          model: require('../models').Tag,
          as: 'tags',
          where: { id: { [Op.in]: tagsIds } },
          through: { attributes: [] }
        }],
        where: baseWhere
      });
      
      if (contacts.length > 0) {
        // Intersection des contacts du segment et des tags
        const contactIds = contacts.map(c => c.id);
        contacts = contactsWithTags.filter(c => contactIds.includes(c.id));
      } else {
        contacts = contactsWithTags;
      }
    } else if (contacts.length === 0 && !segmentId && audience === 'all') {
      // Fallback: audience custom/simple without segment or tags
      contacts = await Contact.findAll({ where: baseWhere });
    }

    // Appliquer la limite d'envois
    if (campagne.limite_envois && contacts.length > campagne.limite_envois) {
      contacts = contacts.slice(0, campagne.limite_envois);
    }

    return contacts;
  }

  async creerEnvois(campagne, destinataires) {
    const envois = [];
    const batchSize = 500; // bulk insert for performance
    for (let i = 0; i < destinataires.length; i += batchSize) {
      const batch = destinataires.slice(i, i + batchSize);
      const rows = batch.map(contact => ({
        campagne_id: campagne.id,
        contact_id: contact.id,
        email_destinataire: contact.email,
        statut: 'en_attente',
        token_tracking: this.genererTokenTracking(),
        actif: true
      }));
      const created = await EnvoiEmail.bulkCreate(rows);
      envois.push(...created);
    }
    return envois;
  }

  async envoyerEmail(campagne, envoi) {
    // Personnaliser le contenu avec tracking
    let htmlContent = await this.personnaliserContenu(campagne.contenu_html, envoi, campagne);
    
    // Ajouter le pixel de tracking pour les ouvertures
    htmlContent = this.ajouterPixelTracking(htmlContent, envoi.token_tracking);
    
    // Ajouter le tracking des clics (+ UTM)
    htmlContent = this.ajouterTrackingClics(htmlContent, envoi.token_tracking, campagne);

    if ((emailConfig.provider || 'smtp') === 'graph') {
      return this.envoyerEmailViaGraph(campagne, envoi, htmlContent);
    }

    const mailOptions = {
      from: emailConfig.from,
      to: envoi.email_destinataire,
      subject: campagne.sujet,
      html: htmlContent,
      text: campagne.contenu_texte || this.htmlToText(htmlContent),
      headers: {
        ...emailConfig.headers,
        'X-Campaign-ID': campagne.id,
        'X-Contact-ID': envoi.contact_id,
        'X-Tracking-Token': envoi.token_tracking
      }
    };

    const info = await this.transporter.sendMail(mailOptions);
    try {
      console.log(`[SMTP] messageId=${info?.messageId} to=${envoi.email_destinataire} campagne=${campagne.id}`);
    } catch {}
    return info;
  }

  async envoyerEmailViaGraph(campagne, envoi, htmlContent) {
    if (!this.graphClient) {
      throw new Error('Client Graph non initialisé');
    }

    const fromEmail = emailConfig.graph?.senderEmail || emailConfig.from;
    const message = {
      message: {
        subject: campagne.sujet,
        body: {
          contentType: 'HTML',
          content: htmlContent
        },
        from: {
          emailAddress: { address: fromEmail }
        },
        toRecipients: [
          { emailAddress: { address: envoi.email_destinataire } }
        ],
        internetMessageHeaders: [
          { name: 'X-Campaign-ID', value: String(campagne.id) },
          { name: 'X-Contact-ID', value: String(envoi.contact_id) },
          { name: 'X-Tracking-Token', value: envoi.token_tracking },
          ...Object.entries(emailConfig.headers || {}).map(([name, value]) => ({ name, value }))
        ]
      },
      saveToSentItems: emailConfig.graph?.saveToSentItems !== false
    };

    // With application permissions, /me is NOT allowed. Always target a specific mailbox.
    const senderUserId = emailConfig.graph?.senderUserId;
    const senderUserPrincipal = emailConfig.graph?.senderEmail || emailConfig.from;
    const userPath = senderUserId
      ? `users/${senderUserId}`
      : (senderUserPrincipal ? `users/${senderUserPrincipal}` : null);
    if (!userPath) {
      throw new Error('Configuration Graph incomplète: définir graph.senderEmail ou graph.senderUserId');
    }
    try {
      const resp = await this.graphClient.api(`/${userPath}/sendMail`).post(message);
      try {
        console.log(`[GRAPH] sendMail to=${envoi.email_destinataire} from=${fromEmail} campagne=${campagne.id} resp=${JSON.stringify(resp)}`);
      } catch {}
      return { success: true };
    } catch (error) {
      // Extraire le message d'erreur Graph détaillé si disponible
      let details = error?.message || 'Unknown Graph error';
      if (error?.code) details += ` code=${error.code}`;
      if (error?.statusCode) details += ` status=${error.statusCode}`;
      if (error?.body) {
        try {
          const parsed = typeof error.body === 'string' ? JSON.parse(error.body) : error.body;
          const msg = parsed?.error?.message || parsed?.message;
          if (msg) details += ` bodyMessage=${msg}`;
        } catch {}
      }
      console.error(`[GRAPH][ERR] sendMail to=${envoi.email_destinataire} campagne=${campagne.id} -> ${details}`);
      throw new Error(details);
    }
  }

  async personnaliserContenu(contenu, envoi, campagne) {
    try {
      let html = contenu || '';
      let prenom = '';
      let nom = '';
      try {
        if (envoi.contact_id) {
          const { Contact } = require('../models');
          const contact = await Contact.findByPk(envoi.contact_id);
          if (contact) { prenom = contact.prenom || ''; nom = contact.nom || ''; }
        }
      } catch {}
      const fullname = [prenom, nom].filter(Boolean).join(' ').trim() || envoi.email_destinataire || '';
      const baseUrl = (process.env.FRONTEND_URL || 'http://localhost:3000');
      const viewInBrowser = `${baseUrl}/view-email?token=${encodeURIComponent(envoi.token_tracking)}&campaign=${encodeURIComponent(campagne?.id || '')}`;
      const preferencesLink = `${baseUrl}/preferences?email=${encodeURIComponent(envoi.email_destinataire)}`;
      html = html
        .replace(/\{\{prenom\}\}/g, prenom)
        .replace(/\{\{nom\}\}/g, nom)
        .replace(/\{\{fullname\}\}/g, fullname)
        .replace(/\{\{email\}\}/g, envoi.email_destinataire)
        .replace(/\{\{tracking_token\}\}/g, envoi.token_tracking)
        .replace(/\{\{unsubscribe_link\}\}/g, `${emailConfig.templates.unsubscribeUrl}?token=${envoi.token_tracking}`)
        .replace(/\{\{tracking_pixel\}\}/g, `<img src="${emailConfig.templates.trackingPixelUrl}?token=${envoi.token_tracking}" width="1" height="1" style="display:none;" />`)
        .replace(/\{\{view_in_browser_link\}\}/g, viewInBrowser)
        .replace(/\{\{preferences_link\}\}/g, preferencesLink);

      // Injecter un footer standard si pas de lien de désabonnement détecté
      const hasUnsub = /unsubscribe_link|se désabonner|se desabonner|unsubscrib/i.test(html);
      if (!hasUnsub) {
        const footer = `
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px">
            <tr><td align="center">
              <p style="font-size:12px;color:#666;margin:0 0 6px">Voir dans le navigateur: <a href="${viewInBrowser}" style="color:#1976d2">ouvrir</a></p>
              <p style="font-size:12px;color:#666;margin:0 0 6px">Gérer vos préférences: <a href="${preferencesLink}" style="color:#1976d2">préférences</a></p>
              <p style="font-size:12px;color:#666;margin:0">Se désabonner: <a href="${emailConfig.templates.unsubscribeUrl}?token=${envoi.token_tracking}" style="color:#1976d2">cliquez ici</a></p>
            </td></tr>
          </table>
        `.trim();
        if (html.includes('</body>')) {
          html = html.replace('</body>', `${footer}</body>`);
        } else {
          html += footer;
        }
      }

      return html;
    } catch {
      return contenu || '';
    }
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

  // Ajouter un pixel de tracking pour les ouvertures
  ajouterPixelTracking(htmlContent, tokenTracking) {
    const trackingPixel = `<img src="${process.env.BASE_URL || 'http://localhost:5000'}/api/tracking/open/${tokenTracking}" width="1" height="1" style="display:none;" />`;
    
    // Insérer le pixel avant la fermeture du body
    if (htmlContent.includes('</body>')) {
      return htmlContent.replace('</body>', `${trackingPixel}</body>`);
    } else {
      return htmlContent + trackingPixel;
    }
  }

  // Ajouter le tracking des clics aux liens
  ajouterTrackingClics(htmlContent, tokenTracking, campagne) {
    // Regex pour trouver tous les liens href
    const linkRegex = /<a\s+([^>]*?)href=["']([^"']+)["']([^>]*?)>/gi;
    
    return htmlContent.replace(linkRegex, (match, beforeHref, url, afterHref) => {
      const lower = (url || '').toLowerCase();
      // Ne pas tracker certains liens
      if (lower.startsWith('mailto:') || lower.startsWith('tel:') || lower.includes('unsubscribe') || lower.includes('desabonnement') || lower.startsWith('#')) {
        return match;
      }
      // UTM params
      try {
        const original = new URL(url, 'https://dummy.base');
        const isHttp = original.protocol === 'http:' || original.protocol === 'https:';
        if (isHttp) {
          if (!original.searchParams.has('utm_source')) original.searchParams.set('utm_source', 'newsletter');
          if (!original.searchParams.has('utm_medium')) original.searchParams.set('utm_medium', 'email');
          if (!original.searchParams.has('utm_campaign') && campagne?.id) original.searchParams.set('utm_campaign', String(campagne.id));
          url = original.href.replace('https://dummy.base', '');
        }
      } catch {}
      
      // Créer l'URL de tracking
      const trackingUrl = `${process.env.BASE_URL || 'http://localhost:5000'}/api/tracking/click/${tokenTracking}?url=${encodeURIComponent(url)}`;
      
      return `<a ${beforeHref}href="${trackingUrl}"${afterHref}>`;
    });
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
          nb_desabonnements: 0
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

  // Mettre à jour les statistiques en temps réel
  async mettreAJourStatistiquesTempsReel(campagneId) {
    try {
      // Compter les envois par statut
      const stats = await EnvoiEmail.findAll({
        where: { campagne_id: campagneId },
        attributes: [
          'statut',
          [sequelize.fn('COUNT', sequelize.col('id')), 'count']
        ],
        group: ['statut']
      });

      // Compter les ouvertures et clics séparément
      const ouverts = await EnvoiEmail.count({
        where: { 
          campagne_id: campagneId,
          date_ouverture: { [Op.not]: null }
        }
      });

      const clics = await EnvoiEmail.count({
        where: { 
          campagne_id: campagneId,
          date_clic: { [Op.not]: null }
        }
      });

      // Calculer les totaux
      let totalEnvoyes = 0;
      let totalErreurs = 0;

      stats.forEach(stat => {
        const count = parseInt(stat.dataValues.count);

        if (stat.statut === 'envoyé' || stat.statut === 'livré' || stat.statut === 'ouvert' || stat.statut === 'cliqué') {
          totalEnvoyes += count;
        }
        if (stat.statut === 'erreur') {
          totalErreurs += count;
        }
      });

      // Mettre à jour les statistiques
      await StatistiqueCampagne.update({
        nb_envoyes: totalEnvoyes,
        nb_ouverts: ouverts,
        nb_clics: clics
      }, {
        where: { campagne_id: campagneId }
      });

      console.log(`Statistiques mises à jour pour campagne ${campagneId}: ${totalEnvoyes} envoyés, ${ouverts} ouverts, ${clics} clics`);
    } catch (error) {
      console.error('Erreur lors de la mise à jour des statistiques temps réel:', error);
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async envoyerTest(email, campagne) {
    try {
      if ((emailConfig.provider || 'smtp') === 'graph') {
        const htmlContent = campagne.contenu_html;
        const dummyEnvoi = { contact_id: 0, token_tracking: 'test-token', email_destinataire: email };
        await this.envoyerEmailViaGraph({ ...campagne, sujet: `[TEST] ${campagne.sujet}` }, dummyEnvoi, htmlContent);
        return { success: true };
      }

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

  // Send a simple email (subject/html) either via Graph or SMTP based on configuration
  async sendGenericEmail(to, subject, html) {
    const fromEmail = emailConfig.graph?.senderEmail || emailConfig.from;
    if ((emailConfig.provider || 'smtp') === 'graph') {
      if (!this.graphClient) throw new Error('Client Graph non initialisé');
      const message = {
        message: {
          subject,
          body: { contentType: 'HTML', content: html },
          from: { emailAddress: { address: fromEmail } },
          toRecipients: [ { emailAddress: { address: to } } ]
        },
        saveToSentItems: emailConfig.graph?.saveToSentItems !== false
      };
      const senderUserId = emailConfig.graph?.senderUserId;
      const senderUserPrincipal = emailConfig.graph?.senderEmail || emailConfig.from;
      const userPath = senderUserId ? `users/${senderUserId}` : (senderUserPrincipal ? `users/${senderUserPrincipal}` : null);
      if (!userPath) throw new Error('Configuration Graph incomplète: définir graph.senderEmail ou graph.senderUserId');
      await this.graphClient.api(`/${userPath}/sendMail`).post(message);
      return { success: true };
    }
    if (!this.transporter) throw new Error('Transporteur SMTP non initialisé');
    const info = await this.transporter.sendMail({ from: emailConfig.from, to, subject, html });
    return { success: true, messageId: info?.messageId };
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
