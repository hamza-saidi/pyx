const cron = require('node-cron');
const { Automation } = require('../models');
const birthdayController = require('../controllers/birthdayController');

// Initialize all background automations
exports.initAutomations = async () => {
  console.log('🔄 Initializing background automations...');

  try {
    // Seed default birthday automation if it doesn't exist
    const [bday] = await Automation.findOrCreate({
      where: { type: 'birthday' },
      defaults: {
        nom: 'Anniversaires VIP',
        actif: false,
        config: { tagFilter: 'Membre VIP' }
      }
    });
    console.log(`📌 Automation seeded: ${bday.nom} [Actif: ${bday.actif}]`);
  } catch (err) {
    console.error('❌ Failed to seed default automations:', err.message);
  }

  // Run every day at 08:00 AM
  cron.schedule('0 8 * * *', async () => {
    console.log(`⏰ [${new Date().toISOString()}] CRON: Checking Birthday Automations...`);
    try {
      // Find if the birthday automation is active
      const birthdayAutomation = await Automation.findOne({ where: { type: 'birthday', actif: true } });
      
      if (birthdayAutomation) {
        console.log('✅ Birthday automation is ACTIVE. Triggering sendToday...');
        
        // We mock req and res because birthdayController.sendToday expects them
        // In a refactored system, the logic would be extracted to a service, but this safely reuses existing logic
        const req = {};
        const res = {
          json: (data) => console.log('🎂 Birthday Emails Sent:', data),
          status: (code) => ({
            json: (error) => console.error(`❌ Birthday Emails Error [${code}]:`, error)
          })
        };
        
        await birthdayController.sendToday(req, res);
      } else {
        console.log('ℹ️ Birthday automation is inactive or not configured.');
      }
    } catch (error) {
      console.error('❌ CRON Error executing birthday automation:', error);
    }
  });

  console.log('✅ Background automations scheduled.');
};
