const express = require("express");
const router = express.Router();
const db = require("./conect");
const respon = require("./response");

router.get("/user", (req, res) => {
  const sql = "SELECT * FORM user";
  db.query(sql, (err, hasil) => {
    respon(200, hasil, "Data semua user");
  });
});
