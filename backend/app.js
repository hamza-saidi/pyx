const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { sequelize } = require('./models');
// const errorHandler = require('./middleware/errorHandler'); // à créer plus tard
const cookieParser = require('cookie-parser');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Import routes (squelettes)
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/user'));
app.use('/api/contacts', require('./routes/contact'));
app.use('/api/tags', require('./routes/tag'));
app.use('/api/segments', require('./routes/segment'));
app.use('/api/campagnes', require('./routes/campagne'));
app.use('/api/statistics', require('./routes/statistics'));
// app.use('/api/events', require('./routes/event')); // remplacé par birthdays
app.use('/api/birthdays', require('./routes/birthday'));
app.use('/api/templates', require('./routes/template'));
app.use('/api/categories', require('./routes/category'));
app.use('/api/distributions', require('./routes/distribution'));
app.use('/api/tracking', require('./routes/tracking'));

// Error handling middleware
// app.use(errorHandler);

module.exports = app; 