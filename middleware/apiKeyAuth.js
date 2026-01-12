const db = require("../conect");

module.exports = function (req, res, next) {
  const apiKey = req.headers["authorization"];
  if (!apiKey) {
    return res.status(401).json({ msg: "No Api Key" });
  }

  db.query("SELECT * FROM user WHERE api_key = ?", [apiKey], (err, rows) => {
    if (err) return res.status(500).json({ msg: "error", error: err.message });
    if (rows.length === 0) {
      return res.status(403).json({ msg: "Invalid Api Key" });
    }

    req.user = rows[0];
    next();
  });
};
