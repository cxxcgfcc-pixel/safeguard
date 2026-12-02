// Adds google-services.json (Firebase Android app, needed for real push) only if the file exists.
const fs = require('fs');
module.exports = ({ config }) => {
  if (fs.existsSync('./google-services.json')) config.android = { ...config.android, googleServicesFile: './google-services.json' };
  return config;
};
