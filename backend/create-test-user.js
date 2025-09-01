const { Sequelize } = require('sequelize');
const bcrypt = require('bcrypt');
const config = require('./config-temp');

async function createTestUser() {
  console.log('🔧 Création d\'un utilisateur de test...\n');

  try {
    // Connexion à la base de données
    const sequelize = new Sequelize('golf_marketing', 'root', '', {
      host: 'localhost',
      dialect: 'mysql',
      logging: false
    });

    await sequelize.authenticate();
    console.log('✅ Connexion à la base de données réussie');

    // Vérifier les utilisateurs existants
    const [users] = await sequelize.query('SELECT id, nom, email, role FROM utilisateur LIMIT 5');
    console.log(`\n📊 Utilisateurs existants: ${users.length}`);
    users.forEach(user => {
      console.log(`   - ${user.nom} (${user.email}) - ${user.role}`);
    });

    if (users.length === 0) {
      console.log('\n👤 Création d\'un utilisateur de test...');
      const hashedPassword = await bcrypt.hash('password', 10);
      
      await sequelize.query(`
        INSERT INTO utilisateur (nom, email, mot_de_passe, role, date_creation) 
        VALUES ('Admin Test', 'admin@test.com', '${hashedPassword}', 'admin', NOW())
      `);
      
      console.log('✅ Utilisateur de test créé: admin@test.com / password');
    } else {
      console.log('\n✅ Utilisateurs existants trouvés');
    }

    // Vérifier les campagnes
    const [campagnes] = await sequelize.query('SELECT id, titre, statut FROM campagne_email LIMIT 5');
    console.log(`\n📧 Campagnes existantes: ${campagnes.length}`);
    campagnes.forEach(camp => {
      console.log(`   - ${camp.titre} (${camp.statut})`);
    });

    await sequelize.close();
    console.log('\n🎉 Vérification terminée !');

  } catch (error) {
    console.error('\n❌ Erreur:', error.message);
    process.exit(1);
  }
}

createTestUser();
