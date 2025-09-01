#!/usr/bin/env node

/**
 * Test simple de l'API sans dépendances externes
 */

const http = require('http');

function testAPI() {
  console.log('🌐 Test simple de l\'API...\n');

  const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/campagnes',
    method: 'GET'
  };

  const req = http.request(options, (res) => {
    console.log(`✅ API accessible ! Statut: ${res.statusCode}`);
    
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      try {
        const jsonData = JSON.parse(data);
        console.log(`📊 Données reçues: ${jsonData.length} campagnes`);
        
        if (jsonData.length > 0) {
          console.log('\n🎯 Campagnes trouvées:');
          jsonData.forEach((campagne, index) => {
            console.log(`   ${index + 1}. ${campagne.titre} (${campagne.statut})`);
          });
        }
      } catch (error) {
        console.log('📋 Réponse brute:', data);
      }
    });
  });

  req.on('error', (error) => {
    console.error('❌ Erreur:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('   💡 Le serveur backend n\'est pas démarré');
      console.error('   💡 Exécutez: node server.js');
    }
  });

  req.end();
}

// Exécuter le test
testAPI();

