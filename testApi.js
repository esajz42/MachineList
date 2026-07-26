const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const db = new sqlite3.Database(path.resolve(__dirname, 'data/database.sqlite'));

db.run("UPDATE parts SET material_id = 2 WHERE id = 1", function(err) {
  if (err) console.error(err);
  console.log("Updated via SQL directly. Changes:", this.changes);
  db.all("SELECT parts.id, parts.material_id, materials.name as material_name FROM parts LEFT JOIN materials ON parts.material_id = materials.id WHERE parts.id = 1", (err, rows) => {
    console.log("Result:", rows);
    db.run("UPDATE parts SET material_id = '3' WHERE id = 1", function(err) {
      console.log("Updated with string. Changes:", this.changes);
      db.all("SELECT parts.id, parts.material_id, materials.name as material_name FROM parts LEFT JOIN materials ON parts.material_id = materials.id WHERE parts.id = 1", (err, rows) => {
        console.log("Result string:", rows);
        db.close();
      });
    });
  });
});
