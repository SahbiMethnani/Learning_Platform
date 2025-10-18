require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 5000;

// ============= CONNEXION MONGODB =============
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/educours?retryWrites=true&w=majority';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Connecté à MongoDB Atlas'))
  .catch(err => console.error('❌ Erreur de connexion MongoDB:', err));

// ============= SCHÉMA MONGOOSE =============
const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['mathematiques', 'java', 'python', 'designpatterns', 'springboot', 'web', 'bases-donnees', 'autres']
  },
  level: {
    type: String,
    required: true
  },
  filename: {
    type: String,
    default: null
  },
  uploadDate: {
    type: Date,
    default: Date.now
  },
  updatedDate: {
    type: Date
  }
});

const Course = mongoose.model('Course', courseSchema);

// ============= MIDDLEWARE =============
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Créer le dossier uploads s'il n'existe pas
const uploadDir = './uploads/courses';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log('📁 Dossier uploads/courses créé');
}

// ============= CONFIGURATION MULTER =============
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const fileFilter = (req, file, cb) => {
  // Accepter les PDF avec différents MIME types possibles
  const allowedMimes = ['application/pdf', 'application/x-pdf', 'application/octet-stream'];
  const isPdf = allowedMimes.includes(file.mimetype) || 
                file.originalname.toLowerCase().endsWith('.pdf');
  
  if (isPdf) {
    console.log('✅ Fichier accepté:', file.originalname, 'MIME:', file.mimetype);
    cb(null, true);
  } else {
    console.log('❌ Fichier rejeté:', file.originalname, 'MIME:', file.mimetype);
    cb(new Error('Seuls les fichiers PDF sont autorisés!'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB max (augmenté)
});

// ============= ROUTES =============

// GET - Récupérer tous les cours
app.get('/api/courses', async (req, res) => {
  try {
    const { category, search } = req.query;
    
    let filter = {};
    
    if (category) {
      filter.category = category;
    }
    
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    const courses = await Course.find(filter).sort({ uploadDate: -1 });
    console.log(`📚 ${courses.length} cours trouvés pour category: ${category || 'toutes'}`);
    res.json(courses);
  } catch (error) {
    console.error('❌ Erreur GET /api/courses:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET - Récupérer un cours par ID
app.get('/api/courses/:id', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({ error: 'Cours non trouvé' });
    }
    
    res.json(course);
  } catch (error) {
    console.error('❌ Erreur GET /api/courses/:id:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST - Créer un nouveau cours avec upload PDF
app.post('/api/courses', upload.single('pdf'), async (req, res) => {
  try {
    console.log('📥 Nouvelle requête POST /api/courses');
    console.log('📄 Body:', req.body);
    console.log('📎 File:', req.file ? req.file.filename : 'Aucun fichier');
    
    const { title, description, category, level } = req.body;
    
    if (!title || !description || !category || !level) {
      return res.status(400).json({ error: 'Tous les champs sont requis' });
    }
    
    const newCourse = new Course({
      title,
      description,
      category,
      level,
      filename: req.file ? req.file.filename : null
    });
    
    await newCourse.save();
    console.log('✅ Cours créé:', newCourse._id);
    res.status(201).json(newCourse);
  } catch (error) {
    console.error('❌ Erreur POST /api/courses:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT - Mettre à jour un cours
app.put('/api/courses/:id', upload.single('pdf'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({ error: 'Cours non trouvé' });
    }
    
    const { title, description, category, level } = req.body;
    
    // Si un nouveau fichier est uploadé, supprimer l'ancien
    if (req.file && course.filename) {
      const oldFilePath = path.join(uploadDir, course.filename);
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
        console.log('🗑️  Ancien fichier supprimé:', course.filename);
      }
    }
    
    // Mettre à jour les champs
    if (title) course.title = title;
    if (description) course.description = description;
    if (category) course.category = category;
    if (level) course.level = level;
    if (req.file) course.filename = req.file.filename;
    course.updatedDate = new Date();
    
    await course.save();
    console.log('✅ Cours mis à jour:', course._id);
    res.json(course);
  } catch (error) {
    console.error('❌ Erreur PUT /api/courses/:id:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE - Supprimer un cours
app.delete('/api/courses/:id', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({ error: 'Cours non trouvé' });
    }
    
    // Supprimer le fichier PDF
    if (course.filename) {
      const filePath = path.join(uploadDir, course.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log('🗑️  Fichier supprimé:', course.filename);
      }
    }
    
    await Course.findByIdAndDelete(req.params.id);
    console.log('✅ Cours supprimé:', req.params.id);
    res.json({ message: 'Cours supprimé avec succès' });
  } catch (error) {
    console.error('❌ Erreur DELETE /api/courses/:id:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET - Télécharger un PDF
app.get('/api/courses/:id/download', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({ error: 'Cours non trouvé' });
    }
    
    if (!course.filename) {
      return res.status(404).json({ error: 'Aucun fichier PDF disponible' });
    }
    
    const filePath = path.join(uploadDir, course.filename);
    
    if (!fs.existsSync(filePath)) {
      console.log('❌ Fichier non trouvé:', filePath);
      return res.status(404).json({ error: 'Fichier non trouvé' });
    }
    
    console.log('📥 Téléchargement:', course.filename);
    res.download(filePath, `${course.title}.pdf`);
  } catch (error) {
    console.error('❌ Erreur GET /api/courses/:id/download:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET - Voir un PDF (streaming)
app.get('/api/courses/:id/view', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course || !course.filename) {
      return res.status(404).json({ error: 'Fichier non trouvé' });
    }
    
    const filePath = path.join(uploadDir, course.filename);
    
    if (!fs.existsSync(filePath)) {
      console.log('❌ Fichier non trouvé:', filePath);
      return res.status(404).json({ error: 'Fichier non trouvé' });
    }
    
    console.log('👁️  Visualisation:', course.filename);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline');
    
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (error) {
    console.error('❌ Erreur GET /api/courses/:id/view:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET - Statistiques
app.get('/api/stats', async (req, res) => {
  try {
    const totalCourses = await Course.countDocuments();
    
    const byCategory = await Course.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    
    const byLevel = await Course.aggregate([
      { $group: { _id: '$level', count: { $sum: 1 } } }
    ]);
    
    const stats = {
      totalCourses,
      byCategory: Object.fromEntries(byCategory.map(item => [item._id, item.count])),
      byLevel: Object.fromEntries(byLevel.map(item => [item._id, item.count]))
    };
    
    console.log('📊 Statistiques demandées');
    res.json(stats);
  } catch (error) {
    console.error('❌ Erreur GET /api/stats:', error);
    res.status(500).json({ error: error.message });
  }
});

// Route de test
app.get('/', (req, res) => {
  res.json({ 
    message: 'API EduCours - Backend avec MongoDB',
    version: '2.1.0',
    database: 'MongoDB Atlas',
    status: 'Running',
    endpoints: [
      'GET /api/courses',
      'GET /api/courses/:id',
      'POST /api/courses',
      'PUT /api/courses/:id',
      'DELETE /api/courses/:id',
      'GET /api/courses/:id/download',
      'GET /api/courses/:id/view',
      'GET /api/stats'
    ]
  });
});

// Gestion des erreurs multer
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    console.error('❌ Erreur Multer:', err);
    return res.status(400).json({ error: `Erreur upload: ${err.message}` });
  } else if (err) {
    console.error('❌ Erreur:', err);
    return res.status(500).json({ error: err.message });
  }
  next();
});

// Démarrer le serveur
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Serveur démarré sur le port ${PORT}`);
  console.log(`📚 API disponible sur http://localhost:${PORT}`);
  console.log(`🗄️  Base de données: MongoDB Atlas`);
  console.log(`📱 Accessible depuis le réseau`);
});