const buildUserSchema = () => {
  console.warn('Deprecated: MongoDB user schema removed after PostgreSQL migration.');
  return null;
};

module.exports = { buildUserSchema };
