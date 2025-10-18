import React, { useState, useEffect } from 'react';
import { BookOpen, Code, Coffee, Database, Layers, Menu, X, Download, Eye, Search, Upload, Plus, Trash2 } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

const categories = [
  { id: 'mathematiques', name: 'Mathématiques', icon: BookOpen, color: 'from-blue-500 to-cyan-500' },
  { id: 'java', name: 'Java', icon: Coffee, color: 'from-orange-500 to-red-500' },
  { id: 'designpatterns', name: 'Design Patterns', icon: Layers, color: 'from-purple-500 to-pink-500' },
  { id: 'springboot', name: 'Spring Boot', icon: Database, color: 'from-green-500 to-emerald-500' },
  { id: 'python', name: 'Python', icon: Code, color: 'from-yellow-500 to-amber-500' }
];

export default function TeachingPlatform() {
  const [selectedCategory, setSelectedCategory] = useState('mathematiques');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [stats, setStats] = useState({});
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'mathematiques',
    level: '',
    pdf: null
  });

  useEffect(() => {
    fetchCourses();
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, searchQuery]);

  const fetchCourses = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/courses?category=${selectedCategory}&search=${searchQuery}`);
      const data = await response.json();
      setCourses(data);
    } catch (error) {
      console.error('Erreur:', error);
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_URL}/stats`);
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Erreur stats:', error);
    }
  };

  const handleUpload = async () => {
    if (!formData.title || !formData.description || !formData.level || !formData.pdf) {
      alert('Veuillez remplir tous les champs');
      return;
    }

    const data = new FormData();
    data.append('title', formData.title);
    data.append('description', formData.description);
    data.append('category', formData.category);
    data.append('level', formData.level);
    data.append('pdf', formData.pdf);

    try {
      const response = await fetch(`${API_URL}/courses`, {
        method: 'POST',
        body: data
      });

      if (response.ok) {
        alert('Cours ajouté avec succès !');
        setShowUploadModal(false);
        setFormData({ title: '', description: '', category: 'mathematiques', level: '', pdf: null });
        fetchCourses();
        fetchStats();
      }
    } catch (error) {
      console.error('Erreur:', error);
      alert('Erreur de connexion au serveur');
    }
  };

  const handleDelete = async (courseId) => {
    if (!window.confirm('Supprimer ce cours ?')) return;

    try {
      const response = await fetch(`${API_URL}/courses/${courseId}`, { method: 'DELETE' });
      if (response.ok) {
        alert('Cours supprimé');
        fetchCourses();
        fetchStats();
      }
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const handleDownload = (courseId) => {
    window.open(`${API_URL}/courses/${courseId}/download`, '_blank');
  };

  const handleView = (courseId) => {
    window.open(`${API_URL}/courses/${courseId}/view`, '_blank');
  };

  const currentCategory = categories.find(cat => cat.id === selectedCategory);
  const CategoryIcon = currentCategory.icon;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="bg-white shadow-sm sticky top-0 z-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-500 p-2 rounded-lg">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 class="text-2xl font-bold text-blue-400">
                  From Zero To Hero
                </h1>
                <p className="text-xs font-bold text-blue-400">Plateforme d'apprentissage</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <button 
                onClick={() => setShowUploadModal(true)}
                className="hidden md:flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-green-400 to-emerald-500 text-white rounded-lg hover:shadow-lg transition-all"
                //className="hidden md:flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all"
              >
                <Plus className="w-4 h-4" />
                <span className="text-sm font-medium">Ajouter</span>
              </button>
              
              <button 
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-lg hover:bg-slate-100"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-4 gap-8">
          <aside className={`lg:block ${mobileMenuOpen ? 'block' : 'hidden'} lg:col-span-1`}>
            <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-24">
              <h2 className="text-lg font-bold text-slate-800 mb-4">Matières</h2>
              <nav className="space-y-2">
                {categories.map(category => {
                  const Icon = category.icon;
                  const count = stats.byCategory?.[category.id] || 0;
                  return (
                    <button
                      key={category.id}
                      onClick={() => {
                        setSelectedCategory(category.id);
                        setMobileMenuOpen(false);
                        setSearchQuery('');
                      }}
                      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                        selectedCategory === category.id
                          ? `bg-gradient-to-r ${category.color} text-white shadow-lg`
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium flex-1 text-left">{category.name}</span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        selectedCategory === category.id ? 'bg-white/20' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </nav>

              <div className="mt-6 p-4 bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl">
                <h3 className="text-sm font-bold text-slate-700 mb-2">Statistiques</h3>
                <p className="text-2xl font-bold text-indigo-600">{stats.totalCourses || 0}</p>
                <p className="text-xs text-slate-600">Cours total</p>
              </div>

              <div className="mt-6 p-4 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                <p className="text-xs text-slate-500 text-center">Google AdSense</p>
              </div>
            </div>
          </aside>

          <main className="lg:col-span-3">
            <div className={`bg-gradient-to-r ${currentCategory.color} rounded-2xl shadow-lg p-8 mb-8 text-white`}>
              <div className="flex items-center space-x-4 mb-4">
                <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                  <CategoryIcon className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="text-3xl font-bold">{currentCategory.name}</h2>
                  <p className="text-white/80 mt-1">{courses.length} cours disponibles</p>
                </div>
              </div>
              
              <div className="relative mt-6">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/60" />
                <input
                  type="text"
                  placeholder="Rechercher un cours..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                />
              </div>
            </div>

            <div className="mb-8 p-6 bg-white rounded-2xl shadow-sm border-2 border-dashed border-slate-200">
              <p className="text-sm text-slate-500 text-center">Google AdSense (728x90)</p>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <p className="text-slate-600">Chargement...</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                {courses.map(course => (
                  <div key={course._id} className="bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group">
                    <div className={`h-2 bg-gradient-to-r ${currentCategory.color}`}></div>
                    <div className="p-6">
                      <div className="flex items-start justify-between mb-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r ${currentCategory.color} text-white`}>
                          {course.level}
                        </span>
                        <button 
                          onClick={() => handleDelete(course._id)}
                          className="text-red-500 hover:text-red-700 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      
                      <h3 className="text-xl font-bold text-slate-800 mb-2">
                        {course.title}
                      </h3>
                      <p className="text-slate-600 text-sm mb-4">
                        {course.description}
                      </p>
                      
                      <div className="flex space-x-2 pt-4 border-t border-slate-100">
                        <button 
                          onClick={() => handleView(course._id)}
                          disabled={!course.filename}
                          //className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all disabled:opacity-50"
                          className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-900 text-white rounded-lg hover:shadow-lg transition-all disabled:opacity-50"

                        >
                          <Eye className="w-4 h-4" />
                          <span className="text-sm font-medium">Voir</span>
                        </button>
                        <button 
                          onClick={() => handleDownload(course._id)}
                          disabled={!course.filename}
                          className="flex items-center justify-center px-4 py-2 border-2 border-slate-200 rounded-lg hover:border-indigo-600 hover:text-indigo-600 transition-all disabled:opacity-50"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {courses.length === 0 && !loading && (
              <div className="text-center py-12 bg-white rounded-2xl shadow-sm">
                <Search className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Aucun cours disponible</p>
              </div>
            )}
          </main>
        </div>
      </div>

      {showUploadModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-slate-800">Nouveau cours</h3>
              <button onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Titre</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  placeholder="Ex: Introduction à Java"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  rows={3}
                  placeholder="Description du cours..."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Catégorie</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Niveau</label>
                <input
                  type="text"
                  value={formData.level}
                  onChange={(e) => setFormData({...formData, level: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  placeholder="Ex: Débutant, Intermédiaire, Avancé"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Fichier PDF</label>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setFormData({...formData, pdf: e.target.files[0]})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                {formData.pdf && (
                  <p className="text-sm text-green-600 mt-2">✓ {formData.pdf.name}</p>
                )}
              </div>
              <button
  onClick={handleUpload}
  className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:shadow-lg transition-all font-medium"
>
  <Upload className="w-5 h-5" />
  <span>Ajouter le cours</span>
</button>

      
            </div>
          </div>
        </div>
      )}

      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-slate-600">
            <p className="font-medium">© 2025 From Zero To Hero - Plateforme d'apprentissage</p>
            <p className="text-sm mt-2">Mathématiques • Java • Design Patterns • Spring Boot • Python</p>
          </div>
        </div>
      </footer>
    </div>
  );
}