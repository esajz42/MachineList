const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.resolve(__dirname, '../data/database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err);
        process.exit(1);
    }
});

const run = (query, params = []) => {
    return new Promise((resolve, reject) => {
        db.run(query, params, function (err) {
            if (err) {
                console.log('Error running sql ' + query);
                console.log(err);
                reject(err);
            } else {
                resolve({ id: this.lastID });
            }
        });
    });
};

const get = (query, params = []) => {
    return new Promise((resolve, reject) => {
        db.get(query, params, (err, result) => {
            if (err) {
                console.log('Error running sql: ' + query);
                console.log(err);
                reject(err);
            } else {
                resolve(result);
            }
        });
    });
};

const all = (query, params = []) => {
    return new Promise((resolve, reject) => {
        db.all(query, params, (err, rows) => {
            if (err) reject(err); else resolve(rows);
        });
    });
}

async function seed() {
    try {
        console.log("Starting BI data wipe...");
        
        // Truncate existing data (Keep Users!)
        await run("DELETE FROM audit_logs");
        await run("DELETE FROM files");
        await run("DELETE FROM processes");
        await run("DELETE FROM parts");
        await run("DELETE FROM jobs");
        await run("DELETE FROM customers");
        await run("DELETE FROM materials");
        await run("DELETE FROM process_types");

        console.log("Data wiped successfully.");

        // Add Celebrity Users
        const celebs = ['Tom Cruise', 'Brad Pitt', 'Angelina Jolie', 'Keanu Reeves'];
        for (const name of celebs) {
            const existing = await get("SELECT id FROM users WHERE username = ?", [name]);
            if (!existing) {
                const hash = bcrypt.hashSync('password123', 8);
                await run("INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)", [name, hash, 'machinist']);
            }
        }
        
        // Get all users
        const allUsers = await all("SELECT id, username FROM users");
        const userIds = allUsers.map(u => u.id);

        console.log("Seeding reference data...");
        // Seed Customers
        const customers = ["Aerospace Dynamics", "Oceanic Tech", "Global Manufacturing Co.", "Stark Industries", "Wayne Enterprises"];
        const custIds = [];
        for (let c of customers) {
            const { id } = await run("INSERT INTO customers (name) VALUES (?)", [c]);
            custIds.push(id);
        }

        // Seed Materials
        const materials = ["Aluminum 6061", "Stainless Steel 304", "Titanium Grade 5", "Brass", "Carbon Fiber", "Polycarbonate"];
        const matIds = [];
        for (let m of materials) {
            const { id } = await run("INSERT INTO materials (name) VALUES (?)", [m]);
            matIds.push(id);
        }

        // Seed Process Types
        const processTypes = [
            { name: "CNC Milling", baseTime: 120 },
            { name: "CNC Turning", baseTime: 90 }, 
            { name: "Wire EDM", baseTime: 240 }, 
            { name: "Laser Cutting", baseTime: 45 }, 
            { name: "Welding", baseTime: 180 }, 
            { name: "Anodizing", baseTime: 60 }, 
            { name: "Quality Inspection", baseTime: 30 }
        ];
        const pTypeObjs = [];
        for (let p of processTypes) {
            const { id } = await run("INSERT INTO process_types (name) VALUES (?)", [p.name]);
            pTypeObjs.push({ id, ...p });
        }
        
        console.log("Seeding massive BI data for jobs...");

        const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
        const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
        
        // Create dates spanning the last 30 days and the next 14 days
        const now = new Date();
        const randDateStr = (minDays, maxDays) => {
            const d = new Date();
            d.setDate(d.getDate() + randInt(minDays, maxDays));
            return d.toISOString().split('T')[0];
        };

        const demoJobs = [
            { name: "Turbine Blade Assembly", partsCount: 4, status: "Completed", offset: -25 },
            { name: "Custom Drone Chassis", partsCount: 3, status: "Completed", offset: -15 },
            { name: "Medical Device Housings", partsCount: 5, status: "Completed", offset: -5 },
            { name: "Automotive Suspension Bracket", partsCount: 2, status: "In Progress", offset: 2 },
            { name: "Underwater Sensor Enclosure", partsCount: 3, status: "Pending", offset: 10 },
            { name: "Satellite Dish Mount", partsCount: 2, status: "Quoting", offset: 20 },
            { name: "Hydraulic Pump Casing", partsCount: 4, status: "Completed", offset: -20 },
            { name: "Titanium Fasteners Batch", partsCount: 1, status: "Completed", offset: -10 },
            { name: "Landing Gear Struts", partsCount: 2, status: "In Progress", offset: -1 },
            { name: "Optics Mount", partsCount: 3, status: "Pending", offset: 5 },
            { name: "Rocket Engine Nozzle", partsCount: 1, status: "Completed", offset: -28 }, // Very old completed
            { name: "Server Rack Frame", partsCount: 2, status: "Completed", offset: -2 }
        ];

        let jobIdx = 1;
        for (const jobConfig of demoJobs) {
            const custId = rand(custIds);
            
            // Randomly decide if a completed job was late
            const isCompleted = jobConfig.status === 'Completed';
            const dueDate = randDateStr(jobConfig.offset, jobConfig.offset + 5);
            let updatedAt = dueDate;
            
            if (isCompleted) {
                // 20% chance to be late
                const isLate = Math.random() < 0.2;
                const completedDate = new Date(dueDate);
                completedDate.setDate(completedDate.getDate() + (isLate ? randInt(1, 5) : randInt(-5, 0)));
                updatedAt = completedDate.toISOString().replace('T', ' ').substring(0, 19);
            } else {
                updatedAt = new Date().toISOString().replace('T', ' ').substring(0, 19);
            }
            
            const assignee = rand(userIds);

            const { id: jobId } = await run(
                "INSERT INTO jobs (name, customer_id, due_date, status, notes, assigned_to, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                [`JOB-${jobIdx}: ${jobConfig.name}`, custId, dueDate, jobConfig.status, `Demo notes for ${jobConfig.name}`, assignee, updatedAt, updatedAt]
            );
            
            for (let p = 1; p <= jobConfig.partsCount; p++) {
                const matId = rand(matIds);
                const partDesc = `Part ${p} for ${jobConfig.name}`;
                const partName = `PRT-${jobId}0${p}: ${partDesc}`;
                const partAssignee = rand(userIds);
                
                const { id: partId } = await run(
                    "INSERT INTO parts (job_id, part_number, description, quantity, material_id, status, assigned_to, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    [jobId, partName, partDesc, randInt(1, 100), matId, jobConfig.status, partAssignee, dueDate]
                );

                // Add 2 to 4 processes per part
                const numProcs = randInt(2, 4);
                for (let px = 1; px <= numProcs; px++) {
                    const typeObj = rand(pTypeObjs);
                    const procAssignee = rand(userIds);
                    
                    let procStatus = jobConfig.status;
                    if (jobConfig.status === 'In Progress') {
                        procStatus = px === 1 ? 'Completed' : (px === 2 ? 'In Progress' : 'Pending');
                    } else if (jobConfig.status === 'Pending') {
                        procStatus = 'Pending';
                    } else if (jobConfig.status === 'Completed') {
                        procStatus = 'Completed';
                    }

                    // Add some remakes and realistic time for BI Dashboard
                    let remakes = 0;
                    if (procStatus === 'Completed') {
                        remakes = Math.random() < 0.15 ? randInt(1, 3) : 0; // 15% chance of remakes
                    }
                    
                    // Time spent varies from base time by up to 30%, plus extra for remakes
                    let timeSpent = procStatus === 'Completed' || procStatus === 'In Progress' ? 
                        Math.floor(typeObj.baseTime * (1 + (Math.random() * 0.6 - 0.3))) + (remakes * typeObj.baseTime * 0.8) : 0;
                        
                    const procName = `PRC-${partId}0${px}`;
                    
                    // Spread completed processes across the last 30 days to make the Throughput Trend chart look good
                    let procUpdatedAt = updatedAt;
                    if (procStatus === 'Completed') {
                         procUpdatedAt = randDateStr(-30, 0) + ' 12:00:00';
                    }

                    await run(
                        "INSERT INTO processes (part_id, name, process_type_id, instructions, status, order_index, time_spent_minutes, remakes, assigned_to, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        [partId, procName, typeObj.id, `Machine ${partName} using ${typeObj.name}`, procStatus, px, timeSpent, remakes, procAssignee, procUpdatedAt]
                    );
                }
            }
            jobIdx++;
        }

        console.log("Demo BI data seeded successfully.");
    } catch (err) {
        console.error("Error seeding data:", err);
    } finally {
        db.close();
    }
}

seed();
