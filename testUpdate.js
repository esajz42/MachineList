const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const db = new sqlite3.Database(path.resolve(__dirname, 'data/database.sqlite'));

db.run("UPDATE parts SET material_id = COALESCE(?, material_id) WHERE id = 1", ["2"], function(err) {
  if (err) console.error(err);
  console.log("Updated. Changes:", this.changes);
  db.get("SELECT material_id FROM parts WHERE id = 1", (err, row) => {
    console.log("New material_id:", row);
    db.close();
  });
});
