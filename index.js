const express = require("express");
const app = express();
const port = 3000;
const db = require("./conect");
const bodyParser = require("body-parser");
const respon = require("./response");

app.use(bodyParser.json());

// app.get("/", (req, res) => {
//   res.send("Hello World!");
// });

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
  const sql = `INSERT INTO pertanyaan (soal, jawaban)VALUES ('${soal}', '${jawaban}')`;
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
