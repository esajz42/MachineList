const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err);
    } else {
        console.log('Connected to the SQLite database.');
        initializeTables();
    }
});

function initializeTables() {
    db.serialize(() => {
        // Users Table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            password_hash TEXT,
            role TEXT DEFAULT 'machinist', -- 'admin', 'manager', 'machinist'
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, (err) => {
            if (err) console.error(err);
            // Insert default admin if not exists
            db.get("SELECT count(*) as count FROM users", (err, row) => {
                if (row && row.count === 0) {
                    const hash = bcrypt.hashSync('admin123', 8);
                    db.run("INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)", ['admin', hash, 'admin']);
                    console.log("Created default admin user (admin / admin123)");
                }
            });
        });

        // Customers Table
        db.run(`CREATE TABLE IF NOT EXISTS customers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Materials Table
        db.run(`CREATE TABLE IF NOT EXISTS materials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Process Types Table
        db.run(`CREATE TABLE IF NOT EXISTS process_types (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Jobs Table
        db.run(`CREATE TABLE IF NOT EXISTS jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            customer TEXT,
            due_date TEXT,
            status TEXT DEFAULT 'Pending',
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Parts Table
        db.run(`CREATE TABLE IF NOT EXISTS parts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            job_id INTEGER,
            part_number TEXT,
            description TEXT,
            quantity INTEGER,
            material TEXT,
            status TEXT DEFAULT 'Pending',
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(job_id) REFERENCES jobs(id) ON DELETE CASCADE
        )`);

        // Processes Table
        db.run(`CREATE TABLE IF NOT EXISTS processes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            part_id INTEGER,
            name TEXT,
            instructions TEXT,
            status TEXT DEFAULT 'Pending',
            order_index INTEGER,
            time_spent_minutes INTEGER DEFAULT 0,
            updated_by_user_id INTEGER,
            problem_notes TEXT,
            remakes INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(part_id) REFERENCES parts(id) ON DELETE CASCADE,
            FOREIGN KEY(updated_by_user_id) REFERENCES users(id)
        )`);

        // Files/Artifacts Table
        db.run(`CREATE TABLE IF NOT EXISTS files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            entity_type TEXT,
            entity_id INTEGER,
            file_name TEXT,
            file_path TEXT,
            uploaded_by_user_id INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(uploaded_by_user_id) REFERENCES users(id)
        )`);
        
        // Audit Logs Table
        db.run(`CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            username TEXT,
            action TEXT,
            entity_type TEXT,
            entity_id INTEGER,
            details TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )`);

        // Notes (Comment Thread) Table
        db.run(`CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            entity_type TEXT,
            entity_id INTEGER,
            user_id INTEGER,
            content TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )`);

        // Messages Table
        db.run(`CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender_id INTEGER,
            receiver_id INTEGER,
            content TEXT,
            is_read BOOLEAN DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(sender_id) REFERENCES users(id),
            FOREIGN KEY(receiver_id) REFERENCES users(id)
        )`);

        // Vendors Table
        db.run(`CREATE TABLE IF NOT EXISTS vendors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Job Materials Table
        db.run(`CREATE TABLE IF NOT EXISTS job_materials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            job_id INTEGER,
            material_id INTEGER,
            vendor_id INTEGER,
            quantity REAL,
            units TEXT,
            cost REAL,
            order_date TEXT,
            due_date TEXT,
            received_date TEXT,
            FOREIGN KEY(job_id) REFERENCES jobs(id) ON DELETE CASCADE,
            FOREIGN KEY(material_id) REFERENCES materials(id),
            FOREIGN KEY(vendor_id) REFERENCES vendors(id)
        )`);

        // Run migrations for existing tables
        runMigrations();
    });
}

function runMigrations() {
    const migrations = [
        "ALTER TABLE jobs ADD COLUMN assigned_to INTEGER;",
        "ALTER TABLE parts ADD COLUMN assigned_to INTEGER;",
        "ALTER TABLE parts ADD COLUMN due_date TEXT;",
        "ALTER TABLE processes ADD COLUMN assigned_to INTEGER;",
        "ALTER TABLE processes ADD COLUMN due_date TEXT;",
        "ALTER TABLE jobs ADD COLUMN customer_id INTEGER;",
        "ALTER TABLE parts ADD COLUMN material_id INTEGER;",
        "ALTER TABLE processes ADD COLUMN process_type_id INTEGER;",
        "ALTER TABLE jobs ADD COLUMN quote_date TEXT;",
        "ALTER TABLE jobs ADD COLUMN quote_number TEXT;",
        "ALTER TABLE jobs ADD COLUMN po_date TEXT;",
        "ALTER TABLE jobs ADD COLUMN material_order_date TEXT;",
        "ALTER TABLE jobs ADD COLUMN material_due_date TEXT;",
        "ALTER TABLE jobs ADD COLUMN material_received_date TEXT;",
        "ALTER TABLE jobs ADD COLUMN material_id INTEGER;",
        "ALTER TABLE jobs ADD COLUMN vendor_id INTEGER;"
    ];

    migrations.forEach(sql => {
        db.run(sql, (err) => {
            if (err) {
                // Ignore "duplicate column name" errors since they mean the migration already ran
                if (!err.message.includes('duplicate column name')) {
                    console.error("Migration error:", err.message);
                }
            } else {
                console.log(`Migration ran successfully: ${sql}`);
            }
        });
    });

    // Data migration: move existing material tracking from jobs to job_materials
    db.run(`
        INSERT INTO job_materials (job_id, material_id, vendor_id, order_date, due_date, received_date)
        SELECT id, material_id, vendor_id, material_order_date, material_due_date, material_received_date
        FROM jobs
        WHERE (material_id IS NOT NULL OR vendor_id IS NOT NULL OR material_order_date IS NOT NULL OR material_due_date IS NOT NULL OR material_received_date IS NOT NULL)
        AND id NOT IN (SELECT job_id FROM job_materials)
    `, (err) => {
        if (err) console.error("Data migration to job_materials error:", err.message);
        else console.log("Data migration to job_materials completed (if applicable).");
    });
}

// Enable foreign key support
db.run("PRAGMA foreign_keys = ON;");

module.exports = db;
