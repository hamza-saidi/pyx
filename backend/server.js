// server.js
const path = require('path');
const express = require('express');
const app = require('./app'); // your current Express app

const { sequelize } = require('./models');
const { CampagneEmail } = require('./models');
const emailService = require('./services/emailService');
const cronService = require('./services/cronService');

const PORT = process.env.PORT || 5000;

// Initialize background automations
cronService.initAutomations();

// ----------------------------
// Serve React frontend
// ----------------------------
const frontendPath = path.join(__dirname, '../'); // adjust if your index.html is in parent folder
app.use(express.static(frontendPath));

// Catch-all for frontend routes (React Router)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next(); // skip API routes
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// ----------------------------
// Start server and scheduler
// ----------------------------
sequelize.sync().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });

  // Simple scheduler to process scheduled campaigns
  let running = false;
  setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const now = new Date();
      const dues = await CampagneEmail.findAll({
        where: {
          statut: 'programmée',
          date_programmation: { [require('sequelize').Op.lte]: now }
        },
        limit: 5
      });

      for (const camp of dues) {
        try {
          console.log(`[Scheduler] Triggering campaign ${camp.id} scheduled at ${camp.date_programmation}`);
          await emailService.envoyerCampagne(camp.id);
        } catch (e) {
          console.error(`[Scheduler] Campaign ${camp.id} failed:`, e.message);
        }
      }
    } catch (e) {
      console.error('[Scheduler] Error:', e.message);
    } finally {
      running = false;
    }
  }, 30 * 1000);
});
