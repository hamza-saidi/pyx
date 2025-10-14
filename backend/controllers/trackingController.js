const { EnvoiEmail, StatistiqueCampagne, sequelize } = require('../models');
const { Op } = require('sequelize');

// Tracking des ouvertures d'emails
exports.trackOpen = async (req, res) => {
  try {
    const { token } = req.params;
    
    // Trouver l'envoi correspondant
    const envoi = await EnvoiEmail.findOne({
      where: { token_tracking: token }
    });

    if (!envoi) {
      return res.status(404).send('Email non trouvé');
    }

    // Mettre à jour les statistiques d'ouverture
    const now = new Date();
    const updates = {
      statut: 'ouvert',
      date_ouverture: now,
      nombre_ouvertures: sequelize.literal('nombre_ouvertures + 1')
    };

    await envoi.update(updates);

    // Mettre à jour les statistiques de la campagne
    await mettreAJourStatistiquesCampagne(envoi.campagne_id);

    // Retourner un pixel transparent 1x1
    const pixel = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      'base64'
    );

    res.set({
      'Content-Type': 'image/png',
      'Content-Length': pixel.length,
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });

    res.send(pixel);
  } catch (error) {
    console.error('Erreur tracking ouverture:', error);
    res.status(500).send('Erreur serveur');
  }
};

// Tracking des clics sur les liens
exports.trackClick = async (req, res) => {
  try {
    const { token } = req.params;
    const { url } = req.query;

    if (!url) {
      return res.status(400).send('URL manquante');
    }

    // Trouver l'envoi correspondant
    const envoi = await EnvoiEmail.findOne({
      where: { token_tracking: token }
    });

    if (!envoi) {
      return res.status(404).send('Email non trouvé');
    }

    // Mettre à jour les statistiques de clic
    const now = new Date();
    const updates = {
      statut: 'cliqué',
      date_clic: now,
      nombre_clics: sequelize.literal('nombre_clics + 1')
    };

    // Ajouter le lien cliqué à la liste
    const liensCliques = envoi.liens_cliques || [];
    if (!liensCliques.includes(url)) {
      liensCliques.push(url);
      updates.liens_cliques = liensCliques;
    }

    await envoi.update(updates);

    // Mettre à jour les statistiques de la campagne
    await mettreAJourStatistiquesCampagne(envoi.campagne_id);

    // Rediriger vers l'URL originale
    res.redirect(url);
  } catch (error) {
    console.error('Erreur tracking clic:', error);
    res.status(500).send('Erreur serveur');
  }
};

// Fonction utilitaire pour mettre à jour les statistiques de campagne
async function mettreAJourStatistiquesCampagne(campagneId) {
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
      nb_clics: clics,
      nb_erreurs: totalErreurs
    }, {
      where: { campagne_id: campagneId }
    });

    console.log(`Statistiques mises à jour pour campagne ${campagneId}: ${totalEnvoyes} envoyés, ${ouverts} ouverts, ${clics} clics`);
  } catch (error) {
    console.error('Erreur lors de la mise à jour des statistiques de campagne:', error);
  }
}
