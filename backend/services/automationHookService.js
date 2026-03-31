const { Automation, ModeleEmail } = require('../models');
const emailService = require('./emailService');

exports.processEvent = async (eventName, payload) => {
  try {
    // console.log(`[AutomationHook] Processing event: ${eventName}`, payload);
    
    // Find all ACTIVE custom automations matching the event trigger
    const automations = await Automation.findAll({ 
      where: { 
        actif: true,
        type: 'custom'
      } 
    });

    const matchingAutomations = automations.filter(auto => {
      try {
        const config = typeof auto.config === 'string' ? JSON.parse(auto.config) : auto.config;
        if (!config || config.trigger !== eventName) return false;

        // Condition checks
        if (eventName === 'tag_added') {
          // payload.tagNames is expected to be an array of tags added
          if (config.condition && payload.tagNames && payload.tagNames.includes(config.condition)) {
             return true;
          }
          return false;
        }

        // contact_added has no condition usually, so it matches
        return true;
      } catch (e) {
        return false;
      }
    });

    if (matchingAutomations.length === 0) return;

    // Trigger emails for matched automations
    for (const auto of matchingAutomations) {
      try {
        const config = typeof auto.config === 'string' ? JSON.parse(auto.config) : auto.config;
        if (!config.action_template_id) continue;

        const template = await ModeleEmail.findByPk(config.action_template_id);
        if (!template) {
           console.error(`[AutomationHook] Template ID ${config.action_template_id} not found for automation ${auto.id}`);
           continue;
        }

        const contact = payload.contact;
        if (!contact || !contact.email) continue;

        console.log(`[AutomationHook] Triggering automation '${auto.nom}' for contact ${contact.email}`);

        // Construct email dynamically
        const sujet = `Notification: ${template.nom}`; // Optional: allow user to configure subject in automation config
        const contenu_html = template.contenu_html;
        const contenu_texte = template.nom; // Fallback
        
        const campagneShim = { id: `auto-${auto.id}-${Date.now()}`, sujet: auto.nom, contenu_html, contenu_texte };
        const envoiShim = { contact_id: contact.id, email_destinataire: contact.email, token_tracking: `auto-${auto.id}-${contact.id}-${Date.now()}` };
        
        await emailService.envoyerEmail(campagneShim, envoiShim);

        // Update last_execution
        auto.derniere_execution = new Date();
        await auto.save();

      } catch (err) {
         console.error(`[AutomationHook] Failed to execute automation ${auto.id}:`, err);
      }
    }

  } catch (err) {
    console.error(`[AutomationHook] Critical error processing event ${eventName}:`, err);
  }
};
