const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'machine-shop-secret-key-123'; // In production, use env var

// Middleware
app.use(cors());
app.use(express.json());

// Setup uploads directory
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)){
    fs.mkdirSync(uploadsDir);
}
// app.use('/uploads', express.static(uploadsDir)); // Removed to restrict access to Admins

// Setup multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});
const upload = multer({ storage: storage });

// --- Auth Routes ---
app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    db.get("SELECT * FROM users WHERE username = ?", [username], (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });

        const passwordIsValid = bcrypt.compareSync(password, user.password_hash);
        if (!passwordIsValid) return res.status(401).json({ error: 'Invalid credentials' });

        const token = jwt.sign({ id: user.id, role: user.role, username: user.username }, JWT_SECRET, {
            expiresIn: 86400 // 24 hours
        });

        res.status(200).json({
            id: user.id,
            username: user.username,
            role: user.role,
            accessToken: token
        });
    });
});

// Middleware to verify token
function verifyToken(req, res, next) {
    const token = req.headers['x-access-token'] || req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(403).json({ error: 'No token provided.' });

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(401).json({ error: 'Unauthorized!' });
        req.userId = decoded.id;
        req.userRole = decoded.role;
        req.username = decoded.username;
        next();
    });
}

// Middleware for manager role (allows admin too)
function requireManager(req, res, next) {
    if (req.userRole !== 'manager' && req.userRole !== 'admin') {
        return res.status(403).json({ error: 'Require Manager or Admin Role!' });
    }
    next();
}

// Middleware for admin role
function requireAdmin(req, res, next) {
    if (req.userRole !== 'admin') {
        return res.status(403).json({ error: 'Require Admin Role!' });
    }
    next();
}

// Helper to log actions
function logAction(userId, username, action, entityType, entityId, details = null) {
    db.run(
        "INSERT INTO audit_logs (user_id, username, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?, ?)",
        [userId, username, action, entityType, entityId, details],
        (err) => { if (err) console.error("Audit Log Error:", err); }
    );
}

// --- Customers API ---
app.get('/api/customers', verifyToken, (req, res) => {
    db.all("SELECT * FROM customers ORDER BY name ASC", [], (err, customers) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(customers);
    });
});

app.post('/api/customers', [verifyToken, requireManager], (req, res) => {
    const { name } = req.body;
    db.run("INSERT INTO customers (name) VALUES (?)", [name], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        logAction(req.userId, req.username, 'CREATE_CUSTOMER', 'customer', this.lastID, JSON.stringify({ name }));
        res.json({ id: this.lastID, name });
    });
});

app.put('/api/customers/:id', [verifyToken, requireAdmin], (req, res) => {
    const { name } = req.body;
    db.run("UPDATE customers SET name = ? WHERE id = ?", [name, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        logAction(req.userId, req.username, 'UPDATE_CUSTOMER', 'customer', req.params.id, JSON.stringify({ name }));
        res.json({ message: 'Customer updated' });
    });
});

app.delete('/api/customers/:id', [verifyToken, requireAdmin], (req, res) => {
    db.run("DELETE FROM customers WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        logAction(req.userId, req.username, 'DELETE_CUSTOMER', 'customer', req.params.id, null);
        res.json({ message: 'Customer deleted' });
    });
});

// --- Materials API ---
app.get('/api/materials', verifyToken, (req, res) => {
    db.all("SELECT * FROM materials ORDER BY name ASC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});
app.post('/api/materials', [verifyToken, requireManager], (req, res) => {
    db.run("INSERT INTO materials (name) VALUES (?)", [req.body.name], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, name: req.body.name });
    });
});
app.put('/api/materials/:id', [verifyToken, requireAdmin], (req, res) => {
    db.run("UPDATE materials SET name = ? WHERE id = ?", [req.body.name, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Material updated' });
    });
});
app.delete('/api/materials/:id', [verifyToken, requireAdmin], (req, res) => {
    db.run("DELETE FROM materials WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Material deleted' });
    });
});

// --- Process Types API ---
app.get('/api/process-types', verifyToken, (req, res) => {
    db.all("SELECT * FROM process_types ORDER BY name ASC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});
app.post('/api/process-types', [verifyToken, requireManager], (req, res) => {
    db.run("INSERT INTO process_types (name) VALUES (?)", [req.body.name], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, name: req.body.name });
    });
});
app.put('/api/process-types/:id', [verifyToken, requireAdmin], (req, res) => {
    db.run("UPDATE process_types SET name = ? WHERE id = ?", [req.body.name, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Process type updated' });
    });
});
app.delete('/api/process-types/:id', [verifyToken, requireAdmin], (req, res) => {
    db.run("DELETE FROM process_types WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Process type deleted' });
    });
});

// --- Vendors API ---
app.get('/api/vendors', verifyToken, (req, res) => {
    db.all("SELECT * FROM vendors ORDER BY name ASC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});
app.post('/api/vendors', [verifyToken, requireManager], (req, res) => {
    db.run("INSERT INTO vendors (name) VALUES (?)", [req.body.name], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, name: req.body.name });
    });
});
app.put('/api/vendors/:id', [verifyToken, requireAdmin], (req, res) => {
    db.run("UPDATE vendors SET name = ? WHERE id = ?", [req.body.name, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Vendor updated' });
    });
});
app.delete('/api/vendors/:id', [verifyToken, requireAdmin], (req, res) => {
    db.run("DELETE FROM vendors WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Vendor deleted' });
    });
});

// --- Jobs API ---
app.get('/api/jobs', verifyToken, (req, res) => {
    db.all(`
        SELECT jobs.id, jobs.name, jobs.customer_id, jobs.due_date, jobs.status, jobs.notes, jobs.created_at, jobs.updated_at, jobs.assigned_to, jobs.quote_date, jobs.quote_number, jobs.po_date, users.username as assigned_to_username
        FROM jobs 
        LEFT JOIN users ON jobs.assigned_to = users.id 
        ORDER BY jobs.created_at DESC
    `, [], (err, jobs) => {
        if (err) return res.status(500).json({ error: err.message });
        
        db.all(`
            SELECT job_materials.*, materials.name as material_name, vendors.name as vendor_name
            FROM job_materials
            LEFT JOIN materials ON job_materials.material_id = materials.id
            LEFT JOIN vendors ON job_materials.vendor_id = vendors.id
        `, [], (err, materials) => {
            if (err) return res.status(500).json({ error: err.message });
            
            db.all(`
                SELECT parts.*, materials.name as material_name 
                FROM parts 
                LEFT JOIN materials ON parts.material_id = materials.id
            `, [], (err, parts) => {
                if (err) return res.status(500).json({ error: err.message });
                
                jobs.forEach(job => {
                    job.job_materials = materials.filter(m => m.job_id === job.id);
                    job.parts = parts.filter(p => p.job_id === job.id);
                });
                res.json(jobs);
            });
        });
    });
});

app.post('/api/jobs', [verifyToken, requireManager], (req, res) => {
    const { name, customer_id, new_customer_name, due_date, notes, assigned_to, status, quote_date, quote_number, po_date, job_materials } = req.body;
    const initialStatus = status || 'Quoting';

    let finalCustId = customer_id || null;

    const insertMaterials = (jobId) => {
        if (!job_materials || job_materials.length === 0) {
            return res.json({ id: jobId, name: `JOB-${jobId}`, customer_id: finalCustId, due_date, assigned_to, status: initialStatus });
        }
        
        let completed = 0;
        let hasError = false;
        job_materials.forEach(mat => {
            db.run(
                "INSERT INTO job_materials (job_id, material_id, vendor_id, quantity, units, cost, order_date, due_date, received_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [jobId, mat.material_id || null, mat.vendor_id || null, mat.quantity || null, mat.units || null, mat.cost || null, mat.order_date || null, mat.due_date || null, mat.received_date || null],
                (err) => {
                    if (err) hasError = true;
                    completed++;
                    if (completed === job_materials.length) {
                        res.json({ id: jobId, name: `JOB-${jobId}`, customer_id: finalCustId, due_date, assigned_to, status: initialStatus, materialError: hasError });
                    }
                }
            );
        });
    };

    const doInsert = () => {
        db.run(
            "INSERT INTO jobs (name, customer_id, due_date, notes, assigned_to, status, quote_date, quote_number, po_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [name, finalCustId, due_date, notes, assigned_to, initialStatus, quote_date, quote_number, po_date],
            function(err) {
                if (err) return res.status(500).json({ error: err.message });
                const jobId = this.lastID;
                const autonumberName = `JOB-${jobId}` + (name ? `: ${name}` : '');
                
                db.run("UPDATE jobs SET name = ? WHERE id = ?", [autonumberName, jobId], (updateErr) => {
                    if (updateErr) console.error("Error setting autonumber:", updateErr);
                    logAction(req.userId, req.username, 'CREATE_JOB', 'job', jobId, JSON.stringify({ name: autonumberName, customer_id: finalCustId }));
                    insertMaterials(jobId);
                });
            }
        );
    };

    if (new_customer_name) {
        db.run("INSERT INTO customers (name) VALUES (?)", [new_customer_name], function(err) {
            if (err) return res.status(500).json({ error: "Failed to create new customer: " + err.message });
            finalCustId = this.lastID;
            doInsert();
        });
    } else {
        doInsert();
    }
});

app.put('/api/jobs/:id', [verifyToken, requireManager], (req, res) => {
    const { name, customer_id, new_customer_name, due_date, notes, assigned_to, status, quote_date, quote_number, po_date, job_materials } = req.body;

    let finalCustId = customer_id || null;

    const updateMaterials = () => {
        db.run("DELETE FROM job_materials WHERE job_id = ?", [req.params.id], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            
            if (!job_materials || job_materials.length === 0) {
                return res.json({ message: 'Job updated' });
            }
            
            let completed = 0;
            let hasError = false;
            job_materials.forEach(mat => {
                db.run(
                    "INSERT INTO job_materials (job_id, material_id, vendor_id, quantity, units, cost, order_date, due_date, received_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    [req.params.id, mat.material_id || null, mat.vendor_id || null, mat.quantity || null, mat.units || null, mat.cost || null, mat.order_date || null, mat.due_date || null, mat.received_date || null],
                    (err) => {
                        if (err) hasError = true;
                        completed++;
                        if (completed === job_materials.length) {
                            res.json({ message: 'Job updated', materialError: hasError });
                        }
                    }
                );
            });
        });
    };

    const doUpdate = () => {
        db.run(
            "UPDATE jobs SET name = COALESCE(?, name), customer_id = COALESCE(?, customer_id), notes = COALESCE(?, notes), assigned_to = COALESCE(?, assigned_to), due_date = COALESCE(?, due_date), status = COALESCE(?, status), quote_date = COALESCE(?, quote_date), quote_number = COALESCE(?, quote_number), po_date = COALESCE(?, po_date), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            [name, finalCustId, notes, assigned_to, due_date, status, quote_date, quote_number, po_date, req.params.id],
            function(err) {
                if (err) return res.status(500).json({ error: err.message });
                logAction(req.userId, req.username, 'UPDATE_JOB', 'job', req.params.id, JSON.stringify(req.body));
                updateMaterials();
            }
        );
    };

    if (new_customer_name) {
        db.run("INSERT INTO customers (name) VALUES (?)", [new_customer_name], function(err) {
            if (err) return res.status(500).json({ error: "Failed to create new customer: " + err.message });
            finalCustId = this.lastID;
            doUpdate();
        });
    } else {
        doUpdate();
    }
});

app.get('/api/jobs/:id', verifyToken, (req, res) => {
    const jobId = req.params.id;
    db.get(`
        SELECT jobs.id, jobs.name, jobs.customer_id, jobs.due_date, jobs.status, jobs.notes, jobs.created_at, jobs.updated_at, jobs.assigned_to, jobs.quote_date, jobs.quote_number, jobs.po_date, users.username as assigned_to_username
        FROM jobs 
        LEFT JOIN users ON jobs.assigned_to = users.id 
        WHERE jobs.id = ?
    `, [jobId], (err, job) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!job) return res.status(404).json({ error: 'Job not found' });
        
        db.all(`
            SELECT job_materials.*, materials.name as material_name, vendors.name as vendor_name
            FROM job_materials
            LEFT JOIN materials ON job_materials.material_id = materials.id
            LEFT JOIN vendors ON job_materials.vendor_id = vendors.id
            WHERE job_materials.job_id = ?
        `, [jobId], (err, materials) => {
            if (err) return res.status(500).json({ error: err.message });
            job.job_materials = materials;

            db.all(`
                SELECT parts.*, users.username as assigned_to_username, materials.name as material_name
                FROM parts 
                LEFT JOIN users ON parts.assigned_to = users.id 
                LEFT JOIN materials ON parts.material_id = materials.id
                WHERE job_id = ?
            `, [jobId], (err, parts) => {
                if (err) return res.status(500).json({ error: err.message });
                job.parts = parts;
                res.json(job);
            });
        });
    });
});

// --- Parts API ---
app.get('/api/parts', verifyToken, (req, res) => {
    db.all(`
        SELECT parts.*, jobs.name as job_name, users.username as assigned_to_username, materials.name as material_name
        FROM parts 
        JOIN jobs ON parts.job_id = jobs.id 
        LEFT JOIN users ON parts.assigned_to = users.id
        LEFT JOIN materials ON parts.material_id = materials.id
        ORDER BY parts.created_at DESC
    `, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});
app.get('/api/parts/:id', verifyToken, (req, res) => {
    const partId = req.params.id;
    db.get(`
        SELECT parts.*, users.username as assigned_to_username, materials.name as material_name
        FROM parts 
        LEFT JOIN users ON parts.assigned_to = users.id 
        LEFT JOIN materials ON parts.material_id = materials.id
        WHERE parts.id = ?
    `, [partId], (err, part) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!part) return res.status(404).json({ error: 'Part not found' });
        
        db.all(`
            SELECT processes.*, users.username as assigned_to_username, process_types.name as process_type_name
            FROM processes 
            LEFT JOIN users ON processes.assigned_to = users.id 
            LEFT JOIN process_types ON processes.process_type_id = process_types.id
            WHERE part_id = ? ORDER BY order_index ASC
        `, [partId], (err, processes) => {
            if (err) return res.status(500).json({ error: err.message });
            part.processes = processes;
            res.json(part);
        });
    });
});

app.get('/api/processes', verifyToken, (req, res) => {
    db.all(`
        SELECT processes.*, parts.part_number, jobs.name as job_name, users.username as assigned_to_username, process_types.name as process_type_name
        FROM processes
        JOIN parts ON processes.part_id = parts.id
        JOIN jobs ON parts.job_id = jobs.id
        LEFT JOIN users ON processes.assigned_to = users.id
        LEFT JOIN process_types ON processes.process_type_id = process_types.id
        ORDER BY processes.updated_at DESC
    `, [], (err, processes) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(processes);
    });
});

app.post('/api/jobs/:id/parts', [verifyToken, requireManager], (req, res) => {
    const jobId = req.params.id;
    const { part_number, description, quantity, material_id, new_material_name, assigned_to, due_date } = req.body;
    
    db.get("SELECT COUNT(*) as count FROM parts WHERE job_id = ?", [jobId], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        const partIndex = (row.count || 0) + 1;

        const insertPart = (matId) => {
            db.run(
                "INSERT INTO parts (job_id, part_number, description, quantity, material_id, assigned_to, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)",
                [jobId, part_number, description, quantity, matId, assigned_to, due_date],
                function(err) {
                    if (err) return res.status(500).json({ error: err.message });
                    const partId = this.lastID;
                    const autonumberName = `${jobId}-${partIndex}` + (part_number ? `: ${part_number}` : '');
                    
                    db.run("UPDATE parts SET part_number = ? WHERE id = ?", [autonumberName, partId], (updateErr) => {
                        if (updateErr) console.error("Error setting autonumber:", updateErr);
                        logAction(req.userId, req.username, 'CREATE_PART', 'part', partId, JSON.stringify({ part_number: autonumberName, description, material_id: matId }));
                        res.json({ id: partId, part_number: autonumberName, assigned_to, due_date, material_id: matId });
                    });
                }
            );
        };

        if (material_id === 'new' && new_material_name) {
            db.run("INSERT INTO materials (name) VALUES (?)", [new_material_name], function(err) {
                if (err) return res.status(500).json({ error: err.message });
                insertPart(this.lastID);
            });
        } else {
            insertPart(material_id || null);
        }
    });
});

app.put('/api/parts/:id', [verifyToken, requireManager], (req, res) => {
    console.log("PUT /api/parts/:id called with body:", req.body);
    const { part_number, description, quantity, material_id, new_material_name, assigned_to, due_date, status } = req.body;
    
    const updatePart = (matId) => {
        // Parse empty strings to null to ensure correct DB types
        const finalMatId = matId === '' ? null : matId;
        const finalAssignedTo = assigned_to === '' ? null : assigned_to;
        const finalDueDate = due_date === '' ? null : due_date;

        console.log("Executing SQL with params:", [part_number, description, quantity, finalMatId, finalAssignedTo, finalDueDate, status, req.params.id]);

        db.run(
            "UPDATE parts SET part_number = COALESCE(?, part_number), description = COALESCE(?, description), quantity = COALESCE(?, quantity), material_id = ?, assigned_to = ?, due_date = ?, status = COALESCE(?, status), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            [part_number, description, quantity, finalMatId, finalAssignedTo, finalDueDate, status, req.params.id],
            function(err) {
                if (err) {
                    console.error("SQL Error in PUT /api/parts/:id:", err);
                    return res.status(500).json({ error: err.message });
                }
                console.log("Update successful. Rows changed:", this.changes);
                logAction(req.userId, req.username, 'UPDATE_PART', 'part', req.params.id, JSON.stringify(req.body));
                res.json({ message: 'Part updated' });
            }
        );
    };

    if (material_id === 'new' && new_material_name) {
        db.run("INSERT INTO materials (name) VALUES (?)", [new_material_name], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            updatePart(this.lastID);
        });
    } else {
        updatePart(material_id);
    }
});

// --- Processes API ---
app.post('/api/parts/:id/processes', [verifyToken, requireManager], (req, res) => {
    const partId = req.params.id;
    const { name, process_type_id, new_process_type_name, instructions, order_index, assigned_to, due_date } = req.body;
    
    db.get("SELECT part_number FROM parts WHERE id = ?", [partId], (err, partRow) => {
        if (err) return res.status(500).json({ error: err.message });
        const partNum = partRow ? partRow.part_number.split(':')[0] : partId;
        
        db.get("SELECT COUNT(*) as count FROM processes WHERE part_id = ?", [partId], (err, countRow) => {
            if (err) return res.status(500).json({ error: err.message });
            const processIndex = (countRow.count || 0) + 1;
            
            const insertProcess = (typeId) => {
                db.run(
                    "INSERT INTO processes (part_id, name, process_type_id, instructions, order_index, assigned_to, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    [partId, name, typeId, instructions, order_index, assigned_to, due_date],
                    function(err) {
                        if (err) return res.status(500).json({ error: err.message });
                        const processId = this.lastID;
                        const autonumberName = `${partNum}-${processIndex}` + (name ? `: ${name}` : '');
                        
                        db.run("UPDATE processes SET name = ? WHERE id = ?", [autonumberName, processId], (updateErr) => {
                            if (updateErr) console.error("Error setting autonumber:", updateErr);
                            logAction(req.userId, req.username, 'CREATE_PROCESS', 'process', processId, JSON.stringify({ name: autonumberName, process_type_id: typeId }));
                            res.json({ id: processId, name: autonumberName, process_type_id: typeId, assigned_to, due_date });
                        });
                    }
                );
            };

            if (process_type_id === 'new' && new_process_type_name) {
                db.run("INSERT INTO process_types (name) VALUES (?)", [new_process_type_name], function(err) {
                    if (err) return res.status(500).json({ error: err.message });
                    insertProcess(this.lastID);
                });
            } else {
                insertProcess(process_type_id || null);
            }
        });
    });
});

app.put('/api/processes/:id', verifyToken, (req, res) => {
    const processId = req.params.id;
    const { status, time_spent_minutes, problem_notes, remakes } = req.body;
    
    // Admins and managers can assign and set due dates, plus edit basic info
    let { name, process_type_id, new_process_type_name, instructions, order_index, assigned_to, due_date } = req.body;
    if (req.userRole !== 'admin' && req.userRole !== 'manager') {
        name = undefined;
        process_type_id = undefined;
        new_process_type_name = undefined;
        instructions = undefined;
        order_index = undefined;
        assigned_to = undefined;
        due_date = undefined; // Do not overwrite if they are a machinist
    }

    const updateProcess = (typeId) => {
        db.run(
            `UPDATE processes SET 
                name = COALESCE(?, name),
                process_type_id = COALESCE(?, process_type_id),
                instructions = COALESCE(?, instructions),
                order_index = COALESCE(?, order_index),
                status = COALESCE(?, status), 
                time_spent_minutes = COALESCE(?, time_spent_minutes),
                problem_notes = COALESCE(?, problem_notes),
                remakes = COALESCE(?, remakes),
                assigned_to = COALESCE(?, assigned_to),
                due_date = COALESCE(?, due_date),
                updated_by_user_id = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?`,
            [name, typeId, instructions, order_index, status, time_spent_minutes, problem_notes, remakes, assigned_to, due_date, req.userId, processId],
            function(err) {
                if (err) return res.status(500).json({ error: err.message });
                logAction(req.userId, req.username, 'UPDATE_PROCESS', 'process', processId, JSON.stringify(req.body));
                res.json({ message: 'Process updated' });
            }
        );
    };

    if (process_type_id === 'new' && new_process_type_name) {
        db.run("INSERT INTO process_types (name) VALUES (?)", [new_process_type_name], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            updateProcess(this.lastID);
        });
    } else {
        updateProcess(process_type_id);
    }
});

// --- Files/Artifacts API ---
app.post('/api/upload', [verifyToken, upload.single('file')], (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    
    const { entity_type, entity_id } = req.body; // 'job', 'part', 'process'
    
    db.run(
        "INSERT INTO files (entity_type, entity_id, file_name, file_path, uploaded_by_user_id) VALUES (?, ?, ?, ?, ?)",
        [entity_type, entity_id, req.file.originalname, req.file.filename, req.userId],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, file_name: req.file.originalname, path: `/uploads/${req.file.filename}` });
        }
    );
});

app.get('/api/files/:entity_type/:entity_id', verifyToken, (req, res) => {
    db.all(
        "SELECT * FROM files WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC",
        [req.params.entity_type, req.params.entity_id],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows);
        }
    );
});

app.get('/api/downloads/:filename', [verifyToken, requireAdmin], (req, res) => {
    const filePath = path.join(uploadsDir, req.params.filename);
    if (fs.existsSync(filePath)) {
        res.download(filePath);
    } else {
        res.status(404).send('File not found');
    }
});

// --- Analytics API ---
app.get('/api/stats', verifyToken, (req, res) => {
    const stats = {};
    const assignedTo = req.query.assigned_to;
    
    let jobQuery = "SELECT status, COUNT(*) as count FROM jobs";
    let partQuery = "SELECT status, COUNT(*) as count FROM parts";
    let jobParams = [];
    let partParams = [];

    if (assignedTo) {
        jobQuery += " WHERE assigned_to = ?";
        jobParams.push(assignedTo);
        partQuery += " WHERE assigned_to = ?";
        partParams.push(assignedTo);
    }

    jobQuery += " GROUP BY status";
    partQuery += " GROUP BY status";

    Promise.all([
        new Promise((resolve, reject) => {
            db.all(jobQuery, jobParams, (err, rows) => {
                if (err) reject(err); else resolve({ jobStatus: rows });
            });
        }),
        new Promise((resolve, reject) => {
            db.all(partQuery, partParams, (err, rows) => {
                if (err) reject(err); else resolve({ partStatus: rows });
            });
        }),
        new Promise((resolve, reject) => {
            let taskQuery = `
                SELECT 'job' as type, jobs.id as entity_id, jobs.name as title, jobs.status, jobs.due_date, users.username as assigned_to_username
                FROM jobs LEFT JOIN users ON jobs.assigned_to = users.id WHERE jobs.status != 'Completed'
            `;
            let taskParams = [];
            if (assignedTo) { taskQuery += " AND jobs.assigned_to = ?"; taskParams.push(assignedTo); }

            taskQuery += ` UNION ALL 
                SELECT 'part' as type, parts.id as entity_id, parts.part_number as title, parts.status, parts.due_date, users.username as assigned_to_username
                FROM parts LEFT JOIN users ON parts.assigned_to = users.id WHERE parts.status != 'Completed'
            `;
            if (assignedTo) { taskQuery += " AND parts.assigned_to = ?"; taskParams.push(assignedTo); }

            taskQuery += ` UNION ALL 
                SELECT 'process' as type, processes.part_id as entity_id, processes.name as title, processes.status, processes.due_date, users.username as assigned_to_username
                FROM processes LEFT JOIN users ON processes.assigned_to = users.id WHERE processes.status != 'Completed'
            `;
            if (assignedTo) { taskQuery += " AND processes.assigned_to = ?"; taskParams.push(assignedTo); }
            
            taskQuery += ` UNION ALL 
                SELECT 'material' as type, jm.job_id as entity_id, m.name as title, 'Pending' as status, jm.due_date, v.name as assigned_to_username
                FROM job_materials jm 
                JOIN materials m ON jm.material_id = m.id 
                LEFT JOIN vendors v ON jm.vendor_id = v.id 
                JOIN jobs j ON jm.job_id = j.id
                WHERE (jm.received_date IS NULL OR jm.received_date = '')
            `;
            if (assignedTo) { taskQuery += " AND j.assigned_to = ?"; taskParams.push(assignedTo); }

            db.all(taskQuery, taskParams, (err, rows) => {
                if (err) reject(err); else resolve({ taskList: rows });
            });
        }),
        new Promise((resolve, reject) => {
            let matQuery = "SELECT COUNT(*) as count FROM job_materials jm JOIN jobs j ON jm.job_id = j.id WHERE (jm.received_date IS NULL OR jm.received_date = '')";
            let matParams = [];
            if (assignedTo) {
                matQuery += " AND j.assigned_to = ?";
                matParams.push(assignedTo);
            }
            db.get(matQuery, matParams, (err, row) => {
                if (err) reject(err); else resolve({ totalPendingMaterials: row ? row.count : 0 });
            });
        }),

        new Promise((resolve, reject) => {
            db.all(`
                SELECT a.*, u.username 
                FROM activity_logs a 
                JOIN users u ON a.user_id = u.id 
                ORDER BY a.created_at DESC LIMIT 5
            `, [], (err, rows) => {
                if (err) reject(err); else resolve({ recentActivity: rows });
            });
        })
    ])
    .then(results => {
        results.forEach(r => Object.assign(stats, r));
        res.json(stats);
    })
    .catch(err => {
        res.status(500).json({ error: err.message });
    });
});

app.get('/api/bi-stats', [verifyToken, requireManager], (req, res) => {
    const stats = {};
    const { start_date, end_date } = req.query;

    let dateFilter = '';
    let params = [];
    
    // Add time boundary if provided
    if (start_date && end_date) {
        dateFilter = ' AND updated_at BETWEEN ? AND ?';
        params = [start_date + ' 00:00:00', end_date + ' 23:59:59'];
    }

    Promise.all([
        // Worker Efficiency
        new Promise((resolve, reject) => {
            let q = `
                SELECT u.username, SUM(p.time_spent_minutes) as total_time, SUM(p.remakes) as total_remakes, COUNT(p.id) as tasks_completed
                FROM processes p
                JOIN users u ON p.assigned_to = u.id
                WHERE p.status = 'Completed' ${dateFilter}
                GROUP BY u.id
            `;
            db.all(q, params, (err, rows) => {
                if (err) reject(err); else resolve({ workerEfficiency: rows });
            });
        }),
        // Process Efficiency
        new Promise((resolve, reject) => {
            let q = `
                SELECT COALESCE(pt.name, p.name) as process_type_name, AVG(p.time_spent_minutes) as avg_time, SUM(p.remakes) as total_remakes
                FROM processes p
                LEFT JOIN process_types pt ON p.process_type_id = pt.id
                WHERE p.status = 'Completed' ${dateFilter}
                GROUP BY COALESCE(p.process_type_id, p.name)
            `;
            db.all(q, params, (err, rows) => {
                if (err) reject(err); else resolve({ processEfficiency: rows });
            });
        }),
        // Delivery Performance
        new Promise((resolve, reject) => {
            let q = `
                SELECT 
                    SUM(CASE WHEN date(updated_at) <= date(due_date) THEN 1 ELSE 0 END) as on_time,
                    SUM(CASE WHEN date(updated_at) > date(due_date) THEN 1 ELSE 0 END) as late
                FROM jobs
                WHERE status = 'Completed' AND due_date IS NOT NULL ${dateFilter}
            `;
            db.get(q, params, (err, row) => {
                if (err) reject(err); else resolve({ deliveryPerformance: row || { on_time: 0, late: 0 } });
            });
        }),
        // Throughput Trends
        new Promise((resolve, reject) => {
            let q = `
                SELECT date(updated_at) as date, SUM(time_spent_minutes) as daily_time 
                FROM processes 
                WHERE time_spent_minutes > 0 ${dateFilter}
                GROUP BY date(updated_at) ORDER BY date ASC
            `;
            db.all(q, params, (err, rows) => {
                if (err) reject(err); else resolve({ biTrends: rows });
            });
        }),
        // Vendor Performance
        new Promise((resolve, reject) => {
            let q = `
                SELECT v.name as vendor_name, 
                       SUM(jm.cost) as total_cost,
                       SUM(CASE WHEN date(jm.received_date) <= date(jm.due_date) THEN 1 ELSE 0 END) as on_time,
                       SUM(CASE WHEN date(jm.received_date) > date(jm.due_date) THEN 1 ELSE 0 END) as late
                FROM job_materials jm
                JOIN vendors v ON jm.vendor_id = v.id
                JOIN jobs j ON jm.job_id = j.id
                WHERE jm.cost IS NOT NULL ${dateFilter.replace('updated_at', 'j.updated_at')}
                GROUP BY v.id
            `;
            db.all(q, params, (err, rows) => {
                if (err) reject(err); else resolve({ vendorPerformance: rows });
            });
        })
    ])
    .then(results => {
        results.forEach(r => Object.assign(stats, r));
        res.json(stats);
    })
    .catch(err => {
        res.status(500).json({ error: err.message });
    });
});

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

// --- User Management API ---
app.get('/api/users/list', verifyToken, (req, res) => {
    db.all("SELECT id, username FROM users", [], (err, users) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(users);
    });
});

app.get('/api/users', [verifyToken, requireAdmin], (req, res) => {
    db.all("SELECT id, username, role, created_at FROM users", [], (err, users) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(users);
    });
});

app.post('/api/users', [verifyToken, requireAdmin], (req, res) => {
    const { username, password, role } = req.body;
    const hash = bcrypt.hashSync(password, 8);
    db.run("INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)", [username, hash, role], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        logAction(req.userId, req.username, 'CREATE_USER', 'user', this.lastID, JSON.stringify({ username, role }));
        res.json({ id: this.lastID, username, role });
    });
});

app.put('/api/users/:id', [verifyToken, requireAdmin], (req, res) => {
    const { role, password } = req.body;
    if (password) {
        const hash = bcrypt.hashSync(password, 8);
        db.run("UPDATE users SET role = ?, password_hash = ? WHERE id = ?", [role, hash, req.params.id], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            logAction(req.userId, req.username, 'UPDATE_USER_PASSWORD', 'user', req.params.id, JSON.stringify({ role }));
            res.json({ message: 'User updated' });
        });
    } else {
        db.run("UPDATE users SET role = ? WHERE id = ?", [role, req.params.id], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            logAction(req.userId, req.username, 'UPDATE_USER_ROLE', 'user', req.params.id, JSON.stringify({ role }));
            res.json({ message: 'User updated' });
        });
    }
});

app.delete('/api/users/:id', [verifyToken, requireAdmin], (req, res) => {
    db.run("DELETE FROM users WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        logAction(req.userId, req.username, 'DELETE_USER', 'user', req.params.id);
        res.json({ message: 'User deleted' });
    });
});

// --- Audit Logs API ---
app.get('/api/audit_logs', [verifyToken, requireManager], (req, res) => {
    db.all("SELECT * FROM audit_logs ORDER BY created_at DESC", [], (err, logs) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(logs);
    });
});

// --- Notes API ---
app.get('/api/notes/:entityType/:entityId', verifyToken, (req, res) => {
    db.all(`
        SELECT notes.*, users.username 
        FROM notes 
        JOIN users ON notes.user_id = users.id 
        WHERE entity_type = ? AND entity_id = ? 
        ORDER BY created_at ASC
    `, [req.params.entityType, req.params.entityId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/notes', verifyToken, (req, res) => {
    const { entity_type, entity_id, content } = req.body;
    db.run(
        "INSERT INTO notes (entity_type, entity_id, user_id, content) VALUES (?, ?, ?, ?)",
        [entity_type, entity_id, req.userId, content],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            logAction(req.userId, req.username, 'ADD_NOTE', entity_type, entity_id, 'Added note');
            res.status(201).json({ id: this.lastID });
        }
    );
});

// --- Messages API ---
app.get('/api/messages/unread-count', verifyToken, (req, res) => {
    db.get("SELECT COUNT(*) as count FROM messages WHERE receiver_id = ? AND is_read = 0", [req.userId], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ count: row.count });
    });
});

app.get('/api/messages/conversations', verifyToken, (req, res) => {
    const query = `
        SELECT u.id, u.username, u.role,
        MAX(m.created_at) as last_message_time,
        SUM(CASE WHEN m.receiver_id = ? AND m.is_read = 0 THEN 1 ELSE 0 END) as unread_count
        FROM users u
        LEFT JOIN messages m ON (m.sender_id = u.id AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = u.id)
        WHERE u.id != ?
        GROUP BY u.id
        ORDER BY unread_count DESC, last_message_time DESC, u.username ASC
    `;
    db.all(query, [req.userId, req.userId, req.userId, req.userId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.get('/api/messages/conversation/:userId', verifyToken, (req, res) => {
    const otherUserId = req.params.userId;
    
    // First, mark unread messages from this user as read
    db.run("UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0", [otherUserId, req.userId], function(err) {
        if (err) console.error("Error marking messages as read:", err);
        
        // Then fetch the conversation
        db.all(`
            SELECT messages.*, s.username as sender_name, r.username as receiver_name
            FROM messages
            JOIN users s ON messages.sender_id = s.id
            JOIN users r ON messages.receiver_id = r.id
            WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
            ORDER BY created_at ASC
        `, [req.userId, otherUserId, otherUserId, req.userId], (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows);
        });
    });
});

app.post('/api/messages', verifyToken, (req, res) => {
    const { receiver_id, content } = req.body;
    db.run(
        "INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)",
        [req.userId, receiver_id, content],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ id: this.lastID, sender_id: req.userId, receiver_id, content, is_read: 0, created_at: new Date().toISOString() });
        }
    );
});

// --- Delete Endpoints ---
app.delete('/api/jobs/:id', [verifyToken, requireManager], (req, res) => {
    db.run("DELETE FROM jobs WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        logAction(req.userId, req.username, 'DELETE_JOB', 'job', req.params.id);
        res.json({ message: 'Job deleted' });
    });
});
app.delete('/api/parts/:id', [verifyToken, requireManager], (req, res) => {
    db.run("DELETE FROM parts WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        logAction(req.userId, req.username, 'DELETE_PART', 'part', req.params.id);
        res.json({ message: 'Part deleted' });
    });
});
app.delete('/api/processes/:id', [verifyToken, requireManager], (req, res) => {
    db.run("DELETE FROM processes WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        logAction(req.userId, req.username, 'DELETE_PROCESS', 'process', req.params.id);
        res.json({ message: 'Process deleted' });
    });
});

// --- Serve React Frontend ---
const frontendPath = path.join(__dirname, 'public');
app.use(express.static(frontendPath));

app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.sendFile(path.join(frontendPath, 'index.html'));
    } else {
        next();
    }
});

app.listen(PORT, () => {
    console.log(`Backend server running on port ${PORT}`);
});
