const express = require('express');
const cors = require('cors');
const db = require('./config/db');

const app = express();
app.use(cors());
app.use(express.json());

// List of all primary entities with their table structure data
const entities = [
  { path: 'emergencies', table: 'Emergencies', pk: 'emergency_id' },
  { path: 'fire-forces', table: 'Fire_Forces', pk: 'fireforce_id' },
  { path: 'police', table: 'Police', pk: 'police_id' },
  { path: 'ambulances', table: 'Ambulances', pk: 'ambulance_id' },
  { path: 'hospitals', table: 'Hospitals', pk: 'hospital_id' },
  { path: 'responders', table: 'Responders', pk: 'responder_id' }
];

// Registering generic CRUD routes for all primary tables
entities.forEach(entity => {
  // GET all records
  app.get(`/api/${entity.path}`, async (req, res) => {
    try {
      const [rows] = await db.query(`SELECT * FROM ${entity.table}`);
      res.json(rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // GET single record by ID
  app.get(`/api/${entity.path}/:id`, async (req, res) => {
    try {
      const [rows] = await db.query(`SELECT * FROM ${entity.table} WHERE ${entity.pk} = ?`, [req.params.id]);
      if (rows.length === 0) return res.status(404).json({ error: 'Record not found' });
      res.json(rows[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST create new record
  app.post(`/api/${entity.path}`, async (req, res) => {
    // Custom logic for emergencies to handle allocations in a transaction
    if (entity.path === 'emergencies' && req.body.allocations) {
      const dbConnection = await db.getConnection();
      try {
        await dbConnection.beginTransaction();
        const data = { ...req.body };
        const allocations = data.allocations;
        delete data.allocations;
        if (data[entity.pk]) delete data[entity.pk];
        
        const keys = Object.keys(data);
        const values = Object.values(data);
        if (keys.length === 0) throw new Error('Empty payload');

        const placeholders = keys.map(() => '?').join(', ');
        const [result] = await dbConnection.query(`INSERT INTO ${entity.table} (${keys.join(', ')}) VALUES (${placeholders})`, values);
        const emergencyId = result.insertId;

        // Process allocations
        for (let alloc of allocations) {
          // alloc = { type: 'fire-forces', units: 2 } (no resource_id needed)
          let tableName, availCol, pkCol;
          if (alloc.type === 'fire-forces') { tableName = 'Fire_Forces'; availCol = 'available_trucks'; pkCol = 'fireforce_id'; }
          else if (alloc.type === 'police') { tableName = 'Police'; availCol = 'available_units'; pkCol = 'police_id'; }
          else if (alloc.type === 'ambulances') { tableName = 'Ambulances'; availCol = 'capacity'; pkCol = 'ambulance_id'; }
          else continue; // Unknown

          let remainingUnits = alloc.units;
          
          // Lock rows with available resources for update
          const [resRows] = await dbConnection.query(`SELECT * FROM ${tableName} WHERE ${availCol} > 0 FOR UPDATE`);
          
          for (let resRecord of resRows) {
             if (remainingUnits <= 0) break;
             let availableInRecord = resRecord[availCol];
             let take = Math.min(availableInRecord, remainingUnits);
             
             remainingUnits -= take;
             
             // Deduct from resource table
             await dbConnection.query(`UPDATE ${tableName} SET ${availCol} = ${availCol} - ? WHERE ${pkCol} = ?`, [take, resRecord[pkCol]]);
             
             // Insert into junction table
             let jTable = alloc.type === 'fire-forces' ? 'Emergency_FireForce' : alloc.type === 'police' ? 'Emergency_Police' : 'Emergency_Ambulance';
             await dbConnection.query(`INSERT INTO ${jTable} (emergency_id, resource_id, units_allocated, status) VALUES (?, ?, ?, 'assigned')`, [emergencyId, resRecord[pkCol], take]);
          }

          if (remainingUnits > 0) {
            throw new Error(`Insufficient units for resource ${alloc.type}. Short by ${remainingUnits}.`);
          }
        }

        await dbConnection.commit();
        res.status(201).json({ message: 'Emergency and allocations created successfully', insertedId: emergencyId });
      } catch (err) {
        await dbConnection.rollback();
        console.error(err);
        res.status(500).json({ error: err.message });
      } finally {
        dbConnection.release();
      }
      return;
    }

    try {
      const data = { ...req.body };
      if (data.allocations) delete data.allocations; // safety cleanup
      if (data[entity.pk]) delete data[entity.pk];
      
      const keys = Object.keys(data);
      const values = Object.values(data);
      if (keys.length === 0) return res.status(400).json({ error: 'Empty payload' });

      const placeholders = keys.map(() => '?').join(', ');
      const query = `INSERT INTO ${entity.table} (${keys.join(', ')}) VALUES (${placeholders})`;
      
      const [result] = await db.query(query, values);
      res.status(201).json({ message: 'Created successfully', insertedId: result.insertId });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // PUT update a record
  app.put(`/api/${entity.path}/:id`, async (req, res) => {
    try {
      const data = { ...req.body };
      if (data[entity.pk]) delete data[entity.pk];
      
      const keys = Object.keys(data);
      const values = Object.values(data);
      
      if (keys.length === 0) return res.status(400).json({ error: 'No fields to update' });

      const setClause = keys.map(key => `${key} = ?`).join(', ');
      values.push(req.params.id); // Add ID for the WHERE clause
      
      const query = `UPDATE ${entity.table} SET ${setClause} WHERE ${entity.pk} = ?`;
      const [result] = await db.query(query, values);
      
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Record not found' });
      res.json({ message: 'Updated successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE a record
  app.delete(`/api/${entity.path}/:id`, async (req, res) => {
    if (entity.path === 'emergencies') {
      const dbConnection = await db.getConnection();
      try {
        await dbConnection.beginTransaction();
        const id = req.params.id;

        const restoreRels = async (jTable, rTable, availCol, pkCol) => {
          const [rows] = await dbConnection.query(`SELECT * FROM ${jTable} WHERE emergency_id = ? AND status = 'assigned'`, [id]);
          for (let row of rows) {
            await dbConnection.query(`UPDATE ${rTable} SET ${availCol} = ${availCol} + ? WHERE ${pkCol} = ?`, [row.units_allocated, row.resource_id]);
          }
          await dbConnection.query(`DELETE FROM ${jTable} WHERE emergency_id = ?`, [id]);
        };

        await restoreRels('Emergency_FireForce', 'Fire_Forces', 'available_trucks', 'fireforce_id');
        await restoreRels('Emergency_Police', 'Police', 'available_units', 'police_id');
        await restoreRels('Emergency_Ambulance', 'Ambulances', 'capacity', 'ambulance_id');

        const [result] = await dbConnection.query(`DELETE FROM ${entity.table} WHERE ${entity.pk} = ?`, [id]);
        if (result.affectedRows === 0) throw new Error('Record not found');

        // Re-number IDs sequentially as requested
        await dbConnection.query(`SET @count = 0`);
        await dbConnection.query(`UPDATE ${entity.table} SET ${entity.pk} = @count:= @count + 1 ORDER BY ${entity.pk}`);
        await dbConnection.query(`ALTER TABLE ${entity.table} AUTO_INCREMENT = 1`);

        await dbConnection.commit();
        res.json({ message: 'Deleted successfully, resources returned, and IDs reordered' });
      } catch (err) {
        await dbConnection.rollback();
        console.error(err);
        res.status(500).json({ error: err.message });
      } finally {
        dbConnection.release();
      }
      return;
    }

    try {
      const query = `DELETE FROM ${entity.table} WHERE ${entity.pk} = ?`;
      const [result] = await db.query(query, [req.params.id]);
      
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Record not found' });
      res.json({ message: 'Deleted successfully' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
});

// --- Junction Tables Logic ---
// Fetch relationships for a specific emergency
app.get('/api/emergencies/:id/relationships', async (req, res) => {
  const { id } = req.params;
  try {
    const [fire] = await db.query(`SELECT e.*, r.station_name, r.location 
      FROM Emergency_FireForce e JOIN Fire_Forces r ON e.resource_id = r.fireforce_id 
      WHERE e.emergency_id = ?`, [id]);
    const [police] = await db.query(`SELECT e.*, r.station_name, r.location 
      FROM Emergency_Police e JOIN Police r ON e.resource_id = r.police_id 
      WHERE e.emergency_id = ?`, [id]);
    const [ambulance] = await db.query(`SELECT e.*, r.vehicle_number 
      FROM Emergency_Ambulance e JOIN Ambulances r ON e.resource_id = r.ambulance_id 
      WHERE e.emergency_id = ?`, [id]);
    
    res.json({ fire, police, ambulance });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Resource Return Endpoints
app.post('/api/return_resource', async (req, res) => {
  const { junction_id, type } = req.body;
  
  const dbConnection = await db.getConnection();
  try {
    await dbConnection.beginTransaction();
    
    let jTable, rTable, availCol, pkCol;
    if (type === 'fire-forces') { jTable = 'Emergency_FireForce'; rTable = 'Fire_Forces'; availCol = 'available_trucks'; pkCol = 'fireforce_id'; }
    else if (type === 'police') { jTable = 'Emergency_Police'; rTable = 'Police'; availCol = 'available_units'; pkCol = 'police_id'; }
    else if (type === 'ambulances') { jTable = 'Emergency_Ambulance'; rTable = 'Ambulances'; availCol = 'capacity'; pkCol = 'ambulance_id'; }
    else throw new Error("Invalid type");

    // Lock junction row
    const [jRows] = await dbConnection.query(`SELECT * FROM ${jTable} WHERE id = ? FOR UPDATE`, [junction_id]);
    if (jRows.length === 0) throw new Error("Allocation not found");
    const allocation = jRows[0];
    if (allocation.status === 'completed') throw new Error("Already completed");

    // Update resource availability
    await dbConnection.query(`UPDATE ${rTable} SET ${availCol} = ${availCol} + ? WHERE ${pkCol} = ?`, [allocation.units_allocated, allocation.resource_id]);
    
    // Mark completed
    await dbConnection.query(`UPDATE ${jTable} SET status = 'completed' WHERE id = ?`, [junction_id]);
    
    await dbConnection.commit();
    res.json({ message: 'Resource returned successfully' });
  } catch (err) {
    await dbConnection.rollback();
    console.error(err);
    res.status(500).json({ error: err.message });
  } finally {
    dbConnection.release();
  }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
