const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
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

async function seed() {
    try {
        console.log("Starting data wipe...");
        
        // Truncate existing data
        await run("DELETE FROM audit_logs");
        await run("DELETE FROM files");
        await run("DELETE FROM processes");
        await run("DELETE FROM parts");
        await run("DELETE FROM jobs");
        await run("DELETE FROM customers");
        await run("DELETE FROM materials");
        await run("DELETE FROM process_types");

        // Reset auto increments
        await run("DELETE FROM sqlite_sequence WHERE name IN ('audit_logs', 'files', 'processes', 'parts', 'jobs', 'customers', 'materials', 'process_types')");

        console.log("Data wiped successfully.");

        console.log("Seeding reference data...");
        // Seed Customers
        const customers = ["Aerospace Dynamics", "Oceanic Tech", "Global Manufacturing Co.", "Stark Industries"];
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
        const processTypes = ["CNC Milling", "CNC Turning", "Wire EDM", "Laser Cutting", "Welding", "Anodizing", "Quality Inspection"];
        const pTypeIds = [];
        for (let p of processTypes) {
            const { id } = await run("INSERT INTO process_types (name) VALUES (?)", [p]);
            pTypeIds.push(id);
        }
        
        console.log("Seeding jobs...");
        const adminUser = await get("SELECT id FROM users WHERE username = 'admin'");
        const adminId = adminUser ? adminUser.id : 1;

        // Helper to get random array element
        const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
        const randDate = (daysOffset) => {
            const d = new Date();
            d.setDate(d.getDate() + daysOffset);
            return d.toISOString().split('T')[0];
        };

        const demoJobs = [
            { name: "Turbine Blade Assembly", partsCount: 3, status: "In Progress" },
            { name: "Custom Drone Chassis", partsCount: 2, status: "Pending" },
            { name: "Medical Device Housings", partsCount: 4, status: "Completed" },
            { name: "Automotive Suspension Bracket", partsCount: 2, status: "Quoting" },
            { name: "Underwater Sensor Enclosure", partsCount: 1, status: "In Progress" },
            { name: "Satellite Dish Mount", partsCount: 2, status: "Pending" }
        ];

        let jobIdx = 1;
        for (const jobConfig of demoJobs) {
            const custId = rand(custIds);
            const { id: jobId } = await run(
                "INSERT INTO jobs (name, customer_id, due_date, status, notes, assigned_to) VALUES (?, ?, ?, ?, ?, ?)",
                [`JOB-${jobIdx}: ${jobConfig.name}`, custId, randDate(Math.floor(Math.random() * 30) - 5), jobConfig.status, `Demo notes for ${jobConfig.name}`, adminId]
            );
            
            for (let p = 1; p <= jobConfig.partsCount; p++) {
                const matId = rand(matIds);
                const partDesc = `Part ${p} for ${jobConfig.name}`;
                const partName = `PRT-${jobId}0${p}: ${partDesc}`;
                const { id: partId } = await run(
                    "INSERT INTO parts (job_id, part_number, description, quantity, material_id, status, assigned_to, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    [jobId, partName, partDesc, Math.floor(Math.random() * 50) + 1, matId, jobConfig.status, adminId, randDate(Math.floor(Math.random() * 20))]
                );

                // Add 2 to 4 processes per part
                const numProcs = Math.floor(Math.random() * 3) + 2;
                for (let px = 1; px <= numProcs; px++) {
                    const typeId = rand(pTypeIds);
                    const procStatus = px === 1 && jobConfig.status !== 'Quoting' ? 'Completed' : (jobConfig.status === 'Completed' ? 'Completed' : 'Pending');
                    const procName = `PRC-${partId}0${px}`;
                    await run(
                        "INSERT INTO processes (part_id, name, process_type_id, instructions, status, order_index, time_spent_minutes, assigned_to) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                        [partId, procName, typeId, `Instructions for ${procName}`, procStatus, px, Math.floor(Math.random() * 120), adminId]
                    );
                }
            }
            jobIdx++;
        }

        console.log("Demo data seeded successfully.");
    } catch (err) {
        console.error("Error seeding data:", err);
    } finally {
        db.close();
    }
}

seed();
