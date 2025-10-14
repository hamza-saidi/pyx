# Golf Huub - Plateforme Marketing Golf Club

## Installation rapide

### 1. Base de données (XAMPP MySQL)
- Importez le script `sql/golf_marketing_schema.sql` dans phpMyAdmin ou via la ligne de commande.

### 2. Backend
```
cd backend
cp .env.example .env # puis modifiez les valeurs si besoin
npm install
npm run dev
```

### 3. Frontend
```
cd frontend
npm install
npm run dev
```

- Frontend accessible sur http://localhost:3000
- Backend API sur http://localhost:5000

---


**Stack :**
- Backend : Node.js, Express, Sequelize, JWT, Nodemailer
- Frontend : React (Vite), Material UI, Redux Toolkit, GrapesJS
- Base de données : MySQL (XAMPP)