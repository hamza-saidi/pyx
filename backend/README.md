# Golf Huub Backend

## Setup

1. Copiez `.env.example` en `.env` et remplissez vos valeurs.
2. Installez les dépendances :
   ```
   npm install
   ```
3. Démarrez le serveur :
   ```
   npm run dev
   ```
4. Assurez-vous que MySQL (XAMPP) tourne et que la base est créée avec le script SQL fourni.

## Scripts

- `npm run dev` — Démarrage avec nodemon (développement)
- `npm start` — Démarrage normal

## Stack

- Node.js, Express.js
- Sequelize ORM (MySQL)
- JWT Auth, bcrypt
- Nodemailer (SMTP) 

## Seed (Données factices)

Pour remplir la base de données avec des données de test :

```
cd backend
node seed.js
```

Cela va supprimer toutes les données existantes et recréer la base avec des données factices. 