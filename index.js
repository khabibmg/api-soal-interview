const express = require("express");
const app = express();
const port = 3000;
const db = require("./conect");
const bodyParser = require("body-parser");
const respon = require("./response");
const generateApiKey = require("./services/generateApiKey");
const bawaApiKey = require("./middleware/apiKeyAuth");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

app.use(bodyParser.json());

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "img/");
  },
  filename: (req, file, cb) => {
    cb(null, req.params.id + "-" + Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage: storage });
app.use("/img", express.static("img"));
// register user
// <===================================================>
app.post("/register", async (req, res) => {
  const { nama, email, password } = req.body;
  db.query(
    `select * from user 
    where nama = ? `,
    [nama],
    (err, rows) => {
      if (err) return res.status(500).json({ msg: "error", error: err.message });
      if (rows.length > 0) {
        return res.status(400).json({ msg: "Username sudah ada" });
      }
      db.query(
        `insert into user (nama, email, password)
          values (?, ?, ?)`,
        [nama, email, password],
        (err, hasil) => {
          if (err) return res.status(500).json({ msg: "error", error: err.message });

          generateApiKey(hasil.insertId)
            .then((apiKey) => {
              res.json({ mbg: "Registrasi sukses", api_key: apiKey });
            })
            .catch((error) => {
              res.status(500).json({ msg: "error", error: error.message });
            });
        }
      );
    }
  );
});
// edit profil
app.put("/user/:id/edit-profil", bawaApiKey, (req, res) => {
  const idUser = req.params.id;
  const { nama, email } = req.body;

  if (parseInt(idUser) !== req.user.id_user) {
    return res.status(403).json({ msg: "ditolak" });
  }

  const sql = `
  update user set nama = ?, email = ? 
  where id_user = ?`;

  db.query(sql, [nama, email, idUser], (err, hasil) => {
    if (err) return res.status(500).json({ msg: "gagal", error: err.message });

    if (hasil.affectedRows > 0) {
      res.json({
        msg: "Berhasil diubah",
        nama: nama,
        email: email,
      });
    } else {
      res.status(404).json({ msg: "user tidak ditemukan" });
    }
  });
});
// login
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  db.query(
    `select * from user
    where email = ? and password = ?`,
    [email, password],
    (error, hasil) => {
      if (error) return res.status(500).json({ msg: "error", error: error.message });
      if (hasil.length === 0) {
        return res.status(401).json({ msg: "coba cek kembali" });
      }
      const user = hasil[0];

      if (!user.api_key) {
        generateApiKey(user.id_user)
          .then((apiKey) => {
            res.json({ msg: "Login berhasil", api_key: apiKey, id_user: user.id_user, nama: user.nama });
          })
          .catch((error) => {
            res.status(500).json({ msg: "error", err: error.message });
          });
      } else {
        res.json({
          msg: "login berhasil",
          api_key: user.api_key,
          id_user: user.id_user,
          nama: user.nama,
          foto: user.foto,
        });
      }
    }
  );
});
// <===================================================>
// testing user
app.get("/user", (req, res) => {
  const sql = "SELECT * FROM user";
  db.query(sql, (hasil) => {
    respon(200, hasil, "Data semua user", res);
  });
});
// .................
// get
app.get("/user/:id/pertanyaan", bawaApiKey, (req, res) => {
  const id = req.params.id;
  if (parseInt(id) !== req.user.id_user) {
    return res.status(403).json({ msg: "tidak boleh akses hak org lain" });
  }
  const sql = `
    select p.id_pertanyaan, p.soal, p.jawaban 
    from pertanyaan P 
    where p.id_user = ?`;
  db.query(sql, [id], (err, hasil) => {
    if (err) return respon(500, [], "gak ada broo", res);
    respon(200, hasil, "tes dulu gak sihh", res);
  });
});
//

// detail
app.get("/user/:id/pertanyaan/:id_pertanyaan", bawaApiKey, (req, res) => {
  const idUser = req.params.id;
  const idPertanyaan = req.params.id_pertanyaan;

  if (parseInt(idUser) !== req.user.id_user) {
    return res.status(403).json({ msg: "tidak boleh akses hak org lain" });
  }

  const sql = `
    select p.id_pertanyaan, p.soal, p.jawaban 
    from pertanyaan p 
    where p.id_user = ? and p.id_pertanyaan = ?`;
  db.query(sql, [idUser, idPertanyaan], (err, hasil) => {
    if (err) return respon(500, [], "database eror pak", res);

    if (hasil.length > 0) {
      respon(200, hasil, `Detail pertanyaan ${idPertanyaan} miliki user ${idUser}`, res);
    } else {
      respon(404, [], "tidak ditemukan pak", res);
    }
  });
});

// edit
app.put("/user/:id/pertanyaan/:id_pertanyaan", bawaApiKey, (req, res) => {
  const idUser = req.params.id;
  const idPertanyaan = req.params.id_pertanyaan;
  const { soal, jawaban } = req.body;

  if (parseInt(idUser) !== req.user.id_user) {
    return res.status(403).json({ msg: "tidak boleh akses hak org lain" });
  }

  const sql = `
  update pertanyaan 
  set soal = ?, jawaban = ? 
  where id_pertanyaan = ? and id_user = ?`;
  db.query(sql, [soal, jawaban, idPertanyaan, idUser], (err, hasil) => {
    if (err) return respon(500, {}, "database error", res);

    if (hasil.affectedRows) {
      respon(200, { isSucces: hasil.affectedRows }, `pertanyaan dengan ${idPertanyaan} dan iduser ${idUser} berhasil di update`, res);
    } else {
      respon(404, {}, "pertanyaan gagal", res);
    }
  });
});

// POST
app.post("/user/:id/pertanyaan", bawaApiKey, (req, res) => {
  const idUser = req.params.id;
  const { soal, jawaban } = req.body;

  if (parseInt(idUser) !== req.user.id_user) {
    return res.status(403).json({ msg: "tidak boleh akses hak org lain" });
  }

  const sql = `
  insert into pertanyaan (soal, jawaban, id_user)
  values (?, ?, ?)`;
  db.query(sql, [soal, jawaban, idUser], (err, hasil) => {
    if (err) return respon(500, {}, "gagal", res);

    respon(201, { id_pertanyaan: hasil.insertId, soal, jawaban, id_user: idUser }, `Pertanyaan berhasil di masukkan`, res);
  });
});

// DELETE
app.delete("/user/:id/pertanyaan/:id_pertanyaan", bawaApiKey, (req, res) => {
  const idUser = req.params.id;
  const idPertanyaan = req.params.id_pertanyaan;

  if (parseInt(idUser) !== req.user.id_user) {
    return res.status(403).json({ msg: "tidak boleh akses hak org lain" });
  }

  const sql = `
  delete from pertanyaan
  where id_pertanyaan = ? and id_user = ?`;
  db.query(sql, [idPertanyaan, idUser], (err, hasil) => {
    if (err) return respon(500, {}, "error", res);

    if (hasil.affectedRows) {
      respon(200, { isSucces: hasil.affectedRows }, `pertanyaan dengan id ${idPertanyaan} miliki user ${idUser} berhasil dihapus`, res);
    } else {
      respon(400, {}, "pertanyaan tidak ditemukan", res);
    }
  });
});
// ....................................................................
// upload
app.post("/user/:id/upload-foto", bawaApiKey, upload.single("foto"), (req, res) => {
  const idUser = req.params.id;

  if (parseInt(idUser) !== req.user.id_user) {
    return res.status(403).json({ msg: "akses ditolak" });
  }
  if (!req.file) {
    return res.status(400).json({ msg: "Gak ada file yang diupload..." });
  }

  const namaFile = req.file.filename;

  const sql = `
  update user set foto = ? 
  where id_user = ?`;

  db.query(sql, [namaFile, idUser], (err, hasil) => {
    if (err) return res.status(500).json({ msg: "Gagal update...", error: err.message });

    res.json({
      msg: "Foto berhasil diupdate",
      foto: namaFile,
    });
  });
});
// ststistik
app.get("/user/:id/statistik", bawaApiKey, (req, res) => {
  const idUser = req.params.id;

  if (parseInt(idUser) !== req.user.id_user) {
    return res.status(403).json({ msg: "ditolak" });
  }

  const sql = `
  select count(*) as total 
  from pertanyaan 
  where id_user = ?`;

  db.query(sql, [idUser], (err, hasil) => {
    if (err) return res.status(500).json({ msg: "Terjadi kealahan", error: err.message });

    const total = hasil[0].total;
    res.json({
      msg: "Berhasil",
      totalSoal: total,
      totalJawaban: total,
    });
  });
});

// ...................................................................
app.get("/", (req, res) => {
  res.send("Hello World!");
});

//....routes... untuk menampilkan semua data seuatu table
app.get("/inter", (req, res) => {
  const sql = "SELECT * FROM pertanyaan";
  db.query(sql, (err, hasil) => {
    if (err) throw err;
    // ini untuk cek di terminal dahulu => console.log({ hasil });
    respon(200, hasil, "ini pesan", res);
  });
});

// ...routes... untuk mencari soeifik suatu data by id kek by nim kek by nip kek by email kek nanti urlnya / routenya http://localhost:3000/mhs/3atau4atau5
app.get("/inter/:id", (req, res) => {
  const id = req.params.id;
  const sql = `SELECT * FROM pertanyaan WHERE id_pertanyaan = ${id}`;
  db.query(sql, (err, hasil) => {
    // console.log(hasil);
    if (err) throw err;
    respon(200, hasil, `find id ${id}`, res);
  });
});

app.post("/inter", (req, res) => {
  // disini menangkap request dr FE semisal dari inputan form / nambah apa
  const { soal, jawaban } = req.body;
  const sql = `INSERT INTO pertanyaan (soal, jawaban) VALUES ('${soal}', '${jawaban}')`;
  db.query(sql, (err, hasil) => {
    // console.log(hasil);
    if (err) respon(500, "error", "tidak masuk dalam", res);
    // console.log(hasil.affectRows);
    if (hasil?.affectedRows) {
      // console.log("datanya masuk");
      const data = {
        isSucces: hasil.affectedRows,
      };
      respon(200, [data], "post postman", res);
    }
  });
  // res.send("ok ok");
  // respon(200, "testing post", "post postman", res);
});

app.put("/inter", (req, res) => {});
app.delete("/inter", (req, res) => {
  res.send("hapus");
});

app.listen(port, () => {
  console.log(`Eample app listening on port ${port}`);
});
