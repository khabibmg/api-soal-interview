const crypto = require("crypto");
const db = require("../conect");

function generateApiKey(userId) {
  return new Promise((resolve, reject) => {
    const apiKey = crypto.randomBytes(23).toString("hex");
    db.query("UPDATE user SET api_key = ? WHERE id_user = ?", [apiKey, userId], (err) => {
      if (err) return reject(err);
      resolve(apiKey);
    });
  });
}

module.exports = generateApiKey;
