module.exports = (sequelize, DataTypes) => {
  const ModeleEmail = sequelize.define('ModeleEmail', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    nom: { type: DataTypes.STRING(100), allowNull: false },
    contenu_html: { type: DataTypes.TEXT, allowNull: false },
    date_creation: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
  }, {
    tableName: 'modele_email',
    timestamps: false
  });
  return ModeleEmail;
}; 