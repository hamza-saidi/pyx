module.exports = {
  // Configuration SMTP par défaut
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false, // true pour 465, false pour autres ports
    auth: {
      user: process.env.SMTP_USER || 'your-email@gmail.com',
      pass: process.env.SMTP_PASS || 'your-app-password'
    },
    tls: {
      rejectUnauthorized: false
    }
  },

  // Configuration de développement (MailHog)
  development: {
    host: 'localhost',
    port: 1025,
    ignoreTLS: true
  },

  // Configuration de l'expéditeur
  from: process.env.SMTP_FROM || 'noreply@golfclub.com',

  // Configuration des en-têtes personnalisés
  headers: {
    'X-Mailer': 'Golf Club Marketing Platform',
    'X-Priority': '3'
  },

  // Limites d'envoi
  limits: {
    emailsPerSecond: 10, // Nombre d'emails par seconde pour éviter le spam
    maxRetries: 3, // Nombre maximum de tentatives en cas d'échec
    retryDelay: 5000 // Délai entre les tentatives en millisecondes
  },

  // Configuration des templates
  templates: {
    unsubscribeUrl: process.env.FRONTEND_URL ? 
      `${process.env.FRONTEND_URL}/unsubscribe` : 
      'http://localhost:3000/unsubscribe',
    trackingPixelUrl: process.env.BACKEND_URL ? 
      `${process.env.BACKEND_URL}/tracking/pixel` : 
      'http://localhost:5000/tracking/pixel'
  }
};
