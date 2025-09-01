#!/usr/bin/env node

/**
 * Script de test pour l'authentification
 * Usage: node test-auth.js
 */

const axios = require('axios');

async function testAuth() {
  console.log('🔐 Test de l\'authentification...\n');

  try {
    // Test de connexion
    console.log('📡 Test POST /api/auth/login...');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@test.com', // Utilisez un email existant dans votre base
      mot_de_passe: 'password'
    });
    
    console.log('✅ Connexion réussie !');
    console.log(`📋 Token: ${loginResponse.data.token.substring(0, 20)}...`);
    console.log(`👤 Utilisateur: ${loginResponse.data.user.nom} (${loginResponse.data.user.role})`);

    // Test de l'API des campagnes avec le token
    console.log('\n📡 Test GET /api/campagnes avec token...');
    const campagnesResponse = await axios.get('http://localhost:5000/api/campagnes', {
      headers: {
        'Authorization': `Bearer ${loginResponse.data.token}`
      }
    });
    
    console.log('✅ API campagnes accessible !');
    console.log(`📊 ${campagnesResponse.data.data?.length || campagnesResponse.data.length} campagnes trouvées`);
    
    if (campagnesResponse.data.data) {
      campagnesResponse.data.data.forEach((campagne, index) => {
        console.log(`   ${index + 1}. ${campagne.titre} (${campagne.statut})`);
      });
    }

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    
    if (error.response) {
      console.error(`   📡 Statut: ${error.response.status}`);
      console.error(`   📋 Erreur: ${JSON.stringify(error.response.data, null, 2)}`);
    }
  }
}

// Exécuter le test
testAuth();
