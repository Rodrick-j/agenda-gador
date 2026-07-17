const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50mb' })); // support large base64 documents

// Ensure server directory exists
const serverDir = __dirname;
if (!fs.existsSync(serverDir)) {
  fs.mkdirSync(serverDir, { recursive: true });
}

const dbPath = path.join(serverDir, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to the SQLite database at:', dbPath);
    initializeDatabase();
  }
});

// Helper for db queries with Promises
function dbRun(query, params = []) {
  return new Promise((resolve, reject) => {
    db.run(query, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function dbAll(query, params = []) {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function dbGet(query, params = []) {
  return new Promise((resolve, reject) => {
    db.get(query, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

// Database Initialization
async function initializeDatabase() {
  try {
    // Create Tables
    await dbRun(`
      CREATE TABLE IF NOT EXISTS appointments (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        date TEXT NOT NULL,
        time TEXT NOT NULL,
        endTime TEXT,
        location TEXT,
        category TEXT NOT NULL,
        priority TEXT NOT NULL,
        attendees TEXT, -- JSON array string
        documents TEXT, -- JSON array string
        createdAt TEXT NOT NULL
      )
    `);

    await dbRun(`
      CREATE TABLE IF NOT EXISTS contacts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        title TEXT NOT NULL,
        institution TEXT NOT NULL,
        phone TEXT,
        email TEXT,
        category TEXT NOT NULL,
        notes TEXT,
        createdAt TEXT NOT NULL
      )
    `);

    await dbRun(`
      CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        size INTEGER NOT NULL,
        category TEXT NOT NULL,
        description TEXT,
        appointmentId TEXT,
        createdAt TEXT NOT NULL,
        dataUrl TEXT -- base64 payload
      )
    `);

    console.log('Database tables verified/created successfully.');
    await seedDataIfEmpty();
  } catch (error) {
    console.error('Database initialization failed:', error);
  }
}

// Seed Initial Data
async function seedDataIfEmpty() {
  try {
    const aptCount = await dbGet('SELECT COUNT(*) as count FROM appointments');
    const contactCount = await dbGet('SELECT COUNT(*) as count FROM contacts');

    const today = new Date();
    const fmt = (d) => d.toISOString().split('T')[0];
    const tom = new Date(today); tom.setDate(tom.getDate() + 1);
    const tom2 = new Date(today); tom2.setDate(tom2.getDate() + 2);

    if (aptCount.count === 0) {
      console.log('Seeding sample appointments...');
      const sampleApts = [
        {
          id: '1',
          title: 'Reunión con el Gobernador',
          description: 'Revisión del Plan Anual de Gestión 2026',
          date: fmt(today),
          time: '09:00',
          endTime: '10:00',
          location: 'Despacho del Gobernador — Piso 5',
          category: 'reunion',
          priority: 'alta',
          attendees: JSON.stringify(['Gobernador', 'Secretario General', 'Director de Planificación']),
          documents: JSON.stringify([]),
          createdAt: new Date().toISOString()
        },
        {
          id: '2',
          title: 'Audiencia Pública — Municipio Vargas',
          description: 'Atención de solicitudes ciudadanas del municipio',
          date: fmt(today),
          time: '11:30',
          endTime: '13:00',
          location: 'Sala de Conferencias A',
          category: 'audiencia',
          priority: 'media',
          attendees: JSON.stringify([]),
          documents: JSON.stringify([]),
          createdAt: new Date().toISOString()
        },
        {
          id: '3',
          title: 'Llamada con Ministerio del Interior',
          description: 'Coordinación de fondos para proyectos sociales',
          date: fmt(tom),
          time: '10:00',
          endTime: '10:30',
          location: 'Llamada Telefónica',
          category: 'llamada',
          priority: 'alta',
          attendees: JSON.stringify([]),
          documents: JSON.stringify([]),
          createdAt: new Date().toISOString()
        },
        {
          id: '4',
          title: 'Firma de Acuerdos Municipales',
          description: 'Rúbrica de los convenios de cooperación intermunicipal',
          date: fmt(tom2),
          time: '15:00',
          endTime: '16:00',
          location: 'Sala Principal',
          category: 'evento',
          priority: 'alta',
          attendees: JSON.stringify([]),
          documents: JSON.stringify([]),
          createdAt: new Date().toISOString()
        }
      ];

      for (const apt of sampleApts) {
        await dbRun(
          `INSERT INTO appointments (id, title, description, date, time, endTime, location, category, priority, attendees, documents, createdAt) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [apt.id, apt.title, apt.description, apt.date, apt.time, apt.endTime, apt.location, apt.category, apt.priority, apt.attendees, apt.documents, apt.createdAt]
        );
      }
    }

    if (contactCount.count === 0) {
      console.log('Seeding sample contacts...');
      const sampleContacts = [
        { id: 'c1', name: 'Lcdo. Carlos Medina', title: 'Gobernador del Estado', institution: 'Gobernación', phone: '0212-555-1234', email: 'gobernador@gobernacion.gob.ve', category: 'gobernacion', notes: '', createdAt: new Date().toISOString() },
        { id: 'c2', name: 'Dra. Ana Rodríguez', title: 'Secretaria General', institution: 'Gobernación', phone: '0212-555-1235', email: 'secretaria@gobernacion.gob.ve', category: 'gobernacion', notes: '', createdAt: new Date().toISOString() },
        { id: 'c3', name: 'Ing. Pedro Gómez', title: 'Alcalde Municipal', institution: 'Alcaldía de Libertador', phone: '0414-123-4567', email: 'alcalde@alcaldialibertador.gob.ve', category: 'alcaldia', notes: '', createdAt: new Date().toISOString() },
        { id: 'c4', name: 'Min. Laura Torres', title: 'Ministra del Interior', institution: 'Ministerio del Interior', phone: '0212-555-9999', email: 'ministra@ministerio.gob.ve', category: 'ministerio', notes: '', createdAt: new Date().toISOString() }
      ];

      for (const c of sampleContacts) {
        await dbRun(
          `INSERT INTO contacts (id, name, title, institution, phone, email, category, notes, createdAt) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [c.id, c.name, c.title, c.institution, c.phone, c.email, c.category, c.notes, c.createdAt]
        );
      }
    }
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

// --- API ROUTES ---

// 1. Appointments (Citas)
app.get('/api/appointments', async (req, res) => {
  try {
    const rows = await dbAll('SELECT * FROM appointments');
    const appointments = rows.map(r => ({
      ...r,
      attendees: r.attendees ? JSON.parse(r.attendees) : [],
      documents: r.documents ? JSON.parse(r.documents) : []
    }));
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/appointments', async (req, res) => {
  try {
    const { id, title, description, date, time, endTime, location, category, priority, attendees, documents, createdAt } = req.body;
    await dbRun(
      `INSERT INTO appointments (id, title, description, date, time, endTime, location, category, priority, attendees, documents, createdAt) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, title, description, date, time, endTime, location, category, priority, JSON.stringify(attendees || []), JSON.stringify(documents || []), createdAt]
    );
    res.status(201).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/appointments/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, date, time, endTime, location, category, priority, attendees, documents } = req.body;
    await dbRun(
      `UPDATE appointments SET title = ?, description = ?, date = ?, time = ?, endTime = ?, location = ?, category = ?, priority = ?, attendees = ?, documents = ? 
       WHERE id = ?`,
      [title, description, date, time, endTime, location, category, priority, JSON.stringify(attendees || []), JSON.stringify(documents || []), id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/appointments/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await dbRun('DELETE FROM appointments WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Contacts (Contactos)
app.get('/api/contacts', async (req, res) => {
  try {
    const rows = await dbAll('SELECT * FROM contacts');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/contacts', async (req, res) => {
  try {
    const { id, name, title, institution, phone, email, category, notes, createdAt } = req.body;
    await dbRun(
      `INSERT INTO contacts (id, name, title, institution, phone, email, category, notes, createdAt) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name, title, institution, phone, email, category, notes, createdAt]
    );
    res.status(201).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/contacts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, title, institution, phone, email, category, notes } = req.body;
    await dbRun(
      `UPDATE contacts SET name = ?, title = ?, institution = ?, phone = ?, email = ?, category = ?, notes = ? 
       WHERE id = ?`,
      [name, title, institution, phone, email, category, notes, id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/contacts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await dbRun('DELETE FROM contacts WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Documents (Documentos)
app.get('/api/documents', async (req, res) => {
  try {
    const rows = await dbAll('SELECT * FROM documents');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/documents', async (req, res) => {
  try {
    const { id, name, type, size, category, description, appointmentId, createdAt, dataUrl } = req.body;
    await dbRun(
      `INSERT INTO documents (id, name, type, size, category, description, appointmentId, createdAt, dataUrl) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name, type, size, category, description, appointmentId, createdAt, dataUrl]
    );
    res.status(201).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/documents/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await dbRun('DELETE FROM documents WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Custom SQL execution (CONSOLA SQL)
app.post('/api/sql', async (req, res) => {
  const { query } = req.body;
  if (!query) {
    return res.status(400).json({ success: false, error: 'Query is required.' });
  }

  try {
    const trimmed = query.trim().toLowerCase();
    if (trimmed.startsWith('select') || trimmed.startsWith('pragma') || trimmed.startsWith('explain') || trimmed.startsWith('show')) {
      const rows = await dbAll(query);
      res.json({ success: true, rows });
    } else {
      const result = await dbRun(query);
      res.json({ 
        success: true, 
        rows: [{ 
          message: 'Query executed successfully.', 
          changes: result.changes, 
          lastID: result.lastID 
        }] 
      });
    }
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Express server is running on http://localhost:${PORT}`);
});
