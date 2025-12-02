import React, { useState, useEffect } from 'react';
import axios from 'axios';

const SettingsLM = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ show: false, message: '', type: 'success' });
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("darkMode") === "true";
  });

  // User profile states
  const [userProfile, setUserProfile] = useState({
    name: '',
    email: '',
    job: '',
    phone: '',
    bio: ''
  });

  // Password change states
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    new_password_confirmation: ''
  });

  // Password visibility states
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
    newUser: false
  });

  // User management states (for admins)
  const [users, setUsers] = useState([]);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserData, setNewUserData] = useState({
    name: '',
    email: '',
    role: '3', // Default to regular user
    job: '',
    password: ''
  });

  // Edit user states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    email: '',
    role: '3',
    job: ''
  });

  // Current user info
  const [currentUser, setCurrentUser] = useState(null);

  // Alert system
  const showAlert = (message, type = 'success', duration = 4000) => {
    setAlert({ show: true, message, type });
    setTimeout(() => {
      setAlert(prev => ({ ...prev, show: false }));
    }, duration);
  };

  // Toggle password visibility
  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  // Load current user data
  const loadCurrentUser = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://127.0.0.1:8000/api/user', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCurrentUser(response.data);
      setUserProfile({
        name: response.data.name || '',
        email: response.data.email || '',
        job: response.data.job || '',
        phone: response.data.phone || '',
        bio: response.data.bio || ''
      });
    } catch (error) {
      console.error('Error loading user data:', error);
      showAlert('هەڵە لە بارکردنی زانیاریەکان', 'error');
    }
  };

  // Load all users (for admins)
const loadUsers = async () => {
  try {
    const token = localStorage.getItem('token');
    const response = await axios.get('http://127.0.0.1:8000/api/users', {
      headers: { Authorization: `Bearer ${token}` }
    });

    // Filter users where role == 2
    const filteredUsers = (response.data.data || response.data).filter(user => user.role === 3);

    setUsers(filteredUsers);
  } catch (error) {
    console.error('Error loading users:', error);
    showAlert('هەڵە لە بارکردنی بەکارهێنەران', 'error');
  }
};


  // Check if user is admin
  const isAdmin = () => {
    return currentUser && (currentUser.role === 3 || currentUser.role === 3);
  };

  // Initialize
  useEffect(() => {
    loadCurrentUser();
  }, []);

  // Load users when admin status is confirmed
  useEffect(() => {
    if (currentUser && isAdmin()) {
      loadUsers();
    }
  }, [currentUser]);

// Handle profile update
const handleProfileUpdate = async (e) => {
  e.preventDefault();
  try {
    setLoading(true);
    const token = localStorage.getItem('token');
    const userId = currentUser.id; // or currentUser.id if different

    await axios.put(`http://127.0.0.1:8000/api/users/${userId}`, userProfile, {
      headers: { Authorization: `Bearer ${token}` },
    });

    showAlert('زانیاریەکان بە سەرکەوتوویی نوێکرانەوە', 'success');
    loadCurrentUser();
  } catch (error) {
    console.error('Error updating profile:', error);
    showAlert('هەڵە لە نوێکردنەوەی زانیاریەکان', 'error');
  } finally {
    setLoading(false);
  }
};

  // Handle password change
const handlePasswordChange = async (e) => {
  e.preventDefault();
  try {
    setLoading(true);
    const token = localStorage.getItem('token');
    const userId = currentUser.id; // Or currentUser.id

    await axios.put(`http://127.0.0.1:8000/api/userspasword/${userId}`, {
      current_password: passwordData.current_password,
      new_password: passwordData.new_password,
      new_password_confirmation: passwordData.new_password_confirmation
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });

    showAlert('پاسوۆرد بە سەرکەوتوویی گۆڕدرا', 'success');

    // Reset form
    setPasswordData({
      current_password: '',
      new_password: '',
      new_password_confirmation: ''
    });
    setShowPasswords({
      current: false,
      new: false,
      confirm: false,
      newUser: false
    });
  } catch (error) {
    console.error('Error changing password:', error);
    const msg = error.response?.data?.message || 'هەڵە لە گۆڕینی پاسوۆرد';
    showAlert(msg, 'error');
  } finally {
    setLoading(false);
  }
};



  // Handle account deletion
  const handleDeleteAccount = async () => {
    if (!window.confirm('دڵنیای لە سڕینەوەی هەمیشەیی ئەکاونتەکەت؟ ئەم کارە ناگەڕێتەوە!')) {
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      await axios.delete('http://127.0.0.1:8000/api/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      showAlert('ئەکاونت بە سەرکەوتوویی سڕایەوە', 'success');
      
      setTimeout(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('darkMode');
        window.location.href = '/';
      }, 2000);
    } catch (error) {
      console.error('Error deleting account:', error);
      showAlert('هەڵە لە سڕینەوەی ئەکاونت', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Handle add new user (for admins)
  const handleAddUser = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      await axios.post('http://127.0.0.1:8000/api/users', newUserData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      showAlert('بەکارهێنەر بە سەرکەوتوویی زیادکرا', 'success');
      setShowAddUser(false);
      setNewUserData({
        name: '',
        email: '',
        role: '3',
        job: '',
        password: ''
      });
      // Reset password visibility
      setShowPasswords(prev => ({ ...prev, newUser: false }));
      loadUsers();
    } catch (error) {
      console.error('Error adding user:', error);
      if (error.response?.data?.errors) {
        const errorMessage = Object.values(error.response.data.errors).flat().join(', ');
        showAlert(errorMessage, 'error');
      } else {
        showAlert('هەڵە لە زیادکردنی بەکارهێنەر', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle edit user
  const handleEditUser = (user) => {
    setEditingUser(user);
    setEditFormData({
      name: user.name || '',
      email: user.email || '',
      role: user.role?.toString() || '3',
      job: user.job || ''
    });
    setShowEditModal(true);
  };

  // Handle update user
  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      const updateData = {
        name: editFormData.name,
        email: editFormData.email,
        role: editFormData.role,
        job: editFormData.job
      };

      await axios.put(`http://127.0.0.1:8000/api/users/${editingUser.id}`, updateData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      showAlert('بەکارهێنەر بە سەرکەوتوویی نوێکرایەوە', 'success');
      setShowEditModal(false);
      loadUsers();
    } catch (error) {
      console.error('Error updating user:', error);
      if (error.response?.data?.errors) {
        const errorMessage = Object.values(error.response.data.errors).flat().join(', ');
        showAlert(errorMessage, 'error');
      } else {
        showAlert('هەڵە لە نوێکردنەوەی بەکارهێنەر', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle delete user (for admins)
  const handleDeleteUser = async (userId) => {
    if (!window.confirm('دڵنیای لە سڕینەوەی ئەم بەکارهێنەرە؟')) {
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      await axios.delete(`http://127.0.0.1:8000/api/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      showAlert('بەکارهێنەر بە سەرکەوتوویی سڕایەوە', 'success');
      loadUsers();
    } catch (error) {
      console.error('Error deleting user:', error);
      showAlert('هەڵە لە سڕینەوەی بەکارهێنەر', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Toggle dark mode
  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    localStorage.setItem('darkMode', newDarkMode.toString());
    document.documentElement.classList.toggle('dark', newDarkMode);
  };

  // Get role display info
  const getRoleInfo = (role) => {
    switch (role.toString()) {
      case '2':
        return { text: 'ئەدمین', emoji: '👑', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300' };
      case '3':
        return { text: 'بەکارهێنەر', emoji: '👤', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' };
      default:
        return { text: 'بەکارهێنەر', emoji: '👤', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' };
    }
  };

  return (
    <div className={`min-h-screen ${darkMode ? 'bg-gray-900' : 'bg-gray-50'} pt-20 transition-colors duration-300`}>
      
      {/* Alert Notification */}
      {alert.show && (
        <div className="fixed top-20 right-4 z-50 animate-fade-in-down">
          <div className={`rounded-2xl shadow-2xl border-2 max-w-sm p-4 ${
            alert.type === 'success' ? 'bg-green-500 border-green-400 text-white' :
            alert.type === 'error' ? 'bg-red-500 border-red-400 text-white' :
            'bg-blue-500 border-blue-400 text-white'
          }`}>
            <div className="flex items-center justify-between">
              <span>{alert.message}</span>
              <button 
                onClick={() => setAlert({ show: false, message: '', type: 'success' })}
                className="text-lg hover:scale-110 transition-transform"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center mr-[5em] justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full transform transition-all duration-300 scale-100">
            <div className="p-6">
              <h3 className="text-xl font-bold text-center mb-6 dark:text-white flex items-center justify-center space-x-2 space-x-reverse">
                <span className="text-2xl">✏️</span>
                <span>دەستکاری کردنی بەکارهێنەر</span>
              </h3>
              <form onSubmit={handleUpdateUser} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-2 dark:text-gray-200 flex items-center space-x-2 space-x-reverse">
                    <span className="text-lg">👤</span>
                    <span>ناو</span>
                  </label>
                  <input
                    type="text"
                    value={editFormData.name}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full p-3 rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2 dark:text-gray-200 flex items-center space-x-2 space-x-reverse">
                    <span className="text-lg">📧</span>
                    <span>ئیمەیڵ</span>
                  </label>
                  <input
                    type="email"
                    value={editFormData.email}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full p-3 rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2 dark:text-gray-200 flex items-center space-x-2 space-x-reverse">
                    <span className="text-lg">🎯</span>
                    <span>ڕۆڵ</span>
                  </label>
                  <select
                    value={editFormData.role}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, role: e.target.value }))}
                    className="w-full p-3 rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-colors"
                  >
                   
                    <option value="3">👑 ئەدمین</option>
                  </select>
                </div>
             
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="flex-1 py-3 rounded-xl bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 font-semibold hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors flex items-center justify-center space-x-2 space-x-reverse"
                  >
                    <span className="text-lg">↩️</span>
                    <span>پاشگەزبوونەوە</span>
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 rounded-xl bg-blue-500 text-white font-semibold hover:bg-blue-600 transition-colors disabled:opacity-50 flex items-center justify-center space-x-2 space-x-reverse"
                  >
                    {loading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>لە پەروەردەکردنە...</span>
                      </>
                    ) : (
                      <>
                        <span className="text-lg">💾</span>
                        <span>نوێکردنەوە</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <div className={`rounded-2xl shadow-2xl border ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} mb-8 transition-colors   lg:mr-[16em] duration-300`}>
          <div className="p-6 border-b dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-800'} flex items-center space-x-3 space-x-reverse`}>
                  <span className="text-3xl">⚙️</span>
                  <span>ڕێکخستنەکان</span>
                </h1>
                <p className={`mt-2 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  بەڕێوەبردنی ئەکاونت و ڕێکخستنەکانی وێبسایت
                </p>
              </div>
              
              {/* Dark Mode Toggle */}
      
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b dark:border-gray-700">
            <div className="flex overflow-x-auto">
              <button
                onClick={() => setActiveTab('profile')}
                className={`flex-1 px-6 py-4 text-center font-medium transition-colors min-w-32 ${
                  activeTab === 'profile'
                    ? darkMode 
                      ? 'bg-blue-900/50 text-blue-300 border-b-2 border-blue-500' 
                      : 'bg-blue-50 text-blue-700 border-b-2 border-blue-500'
                    : darkMode
                      ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <span className="text-lg">👤</span> پڕۆفایل
              </button>
              
              <button
                onClick={() => setActiveTab('security')}
                className={`flex-1 px-6 py-4 text-center font-medium transition-colors min-w-32 ${
                  activeTab === 'security'
                    ? darkMode 
                      ? 'bg-green-900/50 text-green-300 border-b-2 border-green-500' 
                      : 'bg-green-50 text-green-700 border-b-2 border-green-500'
                    : darkMode
                      ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <span className="text-lg">🔒</span> پاراستن
              </button>

              {isAdmin() && (
                <button
                  onClick={() => setActiveTab('users')}
                  className={`flex-1 px-6 py-4 text-center font-medium transition-colors min-w-32 ${
                    activeTab === 'users'
                      ? darkMode 
                        ? 'bg-red-900/50 text-red-300 border-b-2 border-red-500' 
                        : 'bg-red-50 text-red-700 border-b-2 border-red-500'
                      : darkMode
                        ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <span className="text-lg">👥</span> بەکارهێنەران
                </button>
              )}
            </div>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            
            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <div className="max-w-2xl">
                <h2 className={`text-xl font-bold mb-6 ${darkMode ? 'text-white' : 'text-gray-800'} flex items-center space-x-2 space-x-reverse`}>
                  <span className="text-2xl">👤</span>
                  <span>زانیاریەکانی پڕۆفایل</span>
                </h2>
                
                <form onSubmit={handleProfileUpdate} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-200' : 'text-gray-700'} flex items-center space-x-2 space-x-reverse`}>
                        <span>👤</span>
                        <span>ناو</span>
                      </label>
                      <input
                        type="text"
                        value={userProfile.name}
                        onChange={(e) => setUserProfile(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full p-3 rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-colors"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-200' : 'text-gray-700'} flex items-center space-x-2 space-x-reverse`}>
                        <span>📧</span>
                        <span>ئیمەیڵ</span>
                      </label>
                      <input
                        type="email"
                        value={userProfile.email}
                        onChange={(e) => setUserProfile(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full p-3 rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-colors"
                        required
                      />
                    </div>
                    
                 
              
                  </div>
               
                  
                  <div className="flex gap-4 pt-4">
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-8 py-3 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600 transition-colors disabled:opacity-50 flex items-center space-x-2 space-x-reverse"
                    >
                      {loading ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>لە پەروەردەکردنە...</span>
                        </>
                      ) : (
                        <>
                          <span className="text-lg">💾</span>
                          <span>نوێکردنەوەی پڕۆفایل</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Security Tab */}
            {activeTab === 'security' && (
              <div className="max-w-2xl">
                <h2 className={`text-xl font-bold mb-6 ${darkMode ? 'text-white' : 'text-gray-800'} flex items-center space-x-2 space-x-reverse`}>
                  <span className="text-2xl">🔒</span>
                  <span>گۆڕینی پاسوۆرد</span>
                </h2>
                
                <form onSubmit={handlePasswordChange} className="space-y-6">
                  <div>
                    <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-200' : 'text-gray-700'} flex items-center space-x-2 space-x-reverse`}>
                      <span>🔑</span>
                      <span>پاسوۆردی ئێستا</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPasswords.current ? "text" : "password"}
                        value={passwordData.current_password}
                        onChange={(e) => setPasswordData(prev => ({ ...prev, current_password: e.target.value }))}
                        className="w-full p-3 pr-12 rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-colors"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => togglePasswordVisibility('current')}
                        className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                      >
                        <span className="text-lg">{showPasswords.current ? '🙈' : '👁️'}</span>
                      </button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-200' : 'text-gray-700'} flex items-center space-x-2 space-x-reverse`}>
                        <span>🆕</span>
                        <span>پاسوۆردی نوێ</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showPasswords.new ? "text" : "password"}
                          value={passwordData.new_password}
                          onChange={(e) => setPasswordData(prev => ({ ...prev, new_password: e.target.value }))}
                          className="w-full p-3 pr-12 rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-colors"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => togglePasswordVisibility('new')}
                          className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                        >
                          <span className="text-lg">{showPasswords.new ? '🙈' : '👁️'}</span>
                        </button>
                      </div>
                    </div>
                    
                    <div>
                      <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-200' : 'text-gray-700'} flex items-center space-x-2 space-x-reverse`}>
                        <span>🔄</span>
                        <span>دووبارەکردنەوەی پاسوۆردی نوێ</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showPasswords.confirm ? "text" : "password"}
                          value={passwordData.new_password_confirmation}
                          onChange={(e) => setPasswordData(prev => ({ ...prev, new_password_confirmation: e.target.value }))}
                          className="w-full p-3 pr-12 rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-colors"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => togglePasswordVisibility('confirm')}
                          className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                        >
                          <span className="text-lg">{showPasswords.confirm ? '🙈' : '👁️'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-4 pt-4">
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-8 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center space-x-2 space-x-reverse"
                    >
                      {loading ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>لە پەروەردەکردنە...</span>
                        </>
                      ) : (
                        <>
                          <span className="text-lg">🔐</span>
                          <span>گۆڕینی پاسوۆرد</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {/* Danger Zone */}
                <div className="mt-12 pt-8 border-t dark:border-gray-700">
                  <h3 className={`text-lg font-bold mb-4 text-red-600 dark:text-red-400 flex items-center space-x-2 space-x-reverse`}>
                    <span className="text-xl">⚠️</span>
                    <span>ناوچەی مەترسیدار</span>
                  </h3>
                  
                  <div className={`p-6 rounded-xl border-2 border-red-300 dark:border-red-700 ${darkMode ? 'bg-red-900/20' : 'bg-red-50'} transition-colors`}>
                    <p className={`mb-4 ${darkMode ? 'text-red-300' : 'text-red-700'} flex items-center space-x-2 space-x-reverse`}>
                      <span>❗</span>
                      <span>سڕینەوەی هەمیشەیی ئەکاونتەکەت. ئەم کارە ناگەڕێتەوە و هەموو زانیاریەکانت لەدەست دەدەیت.</span>
                    </p>
                    
                    <button
                      onClick={handleDeleteAccount}
                      disabled={loading}
                      className="px-6 py-3 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center space-x-2 space-x-reverse"
                    >
                      <span className="text-lg">🗑️</span>
                      <span>سڕینەوەی ئەکاونت</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Users Management Tab (Admin Only) */}
            {activeTab === 'users' && isAdmin() && (
              <div>
                <div className="flex flex-col sm:flex-row items-center justify-between mb-6">
                  <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-800'} flex items-center space-x-2 space-x-reverse`}>
                    <span className="text-2xl">👥</span>
                    <span>بەڕێوەبردنی بەکارهێنەران</span>
                  </h2>
                  
                  <button
                    onClick={() => setShowAddUser(!showAddUser)}
                    className={`px-6 py-3 rounded-xl font-semibold transition-colors flex items-center space-x-2 space-x-reverse mt-4 sm:mt-0 ${
                      showAddUser 
                        ? 'bg-gray-500 text-white hover:bg-gray-600' 
                        : 'bg-green-500 text-white hover:bg-green-600'
                    }`}
                  >
                    <span className="text-lg">{showAddUser ? '−' : '+'}</span>
                    <span className="text-lg">👤</span>
                    <span>زیادکردنی بەکارهێنەر</span>
                  </button>
                </div>

                {/* Add User Form */}
                {showAddUser && (
                  <div className="mb-8 p-6 rounded-xl border-2 border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20 transition-colors">
                    <h3 className={`font-semibold mb-6 text-lg ${darkMode ? 'text-green-300' : 'text-green-700'} flex items-center space-x-2 space-x-reverse`}>
                      <span className="text-xl">➕</span>
                      <span>زیادکردنی بەکارهێنەری نوێ</span>
                    </h3>
                    
                    <form onSubmit={handleAddUser} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-200' : 'text-gray-700'} flex items-center space-x-2 space-x-reverse`}>
                          <span>👤</span>
                          <span>ناو</span>
                        </label>
                        <input
                          type="text"
                          value={newUserData.name}
                          onChange={(e) => setNewUserData(prev => ({ ...prev, name: e.target.value }))}
                          className="w-full p-3 rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-colors"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-200' : 'text-gray-700'} flex items-center space-x-2 space-x-reverse`}>
                          <span>📧</span>
                          <span>ئیمەیڵ</span>
                        </label>
                        <input
                          type="email"
                          value={newUserData.email}
                          onChange={(e) => setNewUserData(prev => ({ ...prev, email: e.target.value }))}
                          className="w-full p-3 rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-colors"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-200' : 'text-gray-700'} flex items-center space-x-2 space-x-reverse`}>
                          <span>🎯</span>
                          <span>ڕۆڵ</span>
                        </label>
                        <select
                          value={newUserData.role}
                          onChange={(e) => setNewUserData(prev => ({ ...prev, role: e.target.value }))}
                          className="w-full p-3 rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-colors"
                        >
                          
                          <option value="3">👑 ئەدمین</option>
                        </select>
                      </div>
                    
                      
                      <div className="md:col-span-2">
                        <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-200' : 'text-gray-700'} flex items-center space-x-2 space-x-reverse`}>
                          <span>🔑</span>
                          <span>پاسوۆرد</span>
                        </label>
                        <div className="relative">
                          <input
                            type={showPasswords.newUser ? "text" : "password"}
                            value={newUserData.password}
                            onChange={(e) => setNewUserData(prev => ({ ...prev, password: e.target.value }))}
                            className="w-full p-3 pr-12 rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-colors"
                            required
                            minLength="6"
                          />
                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility('newUser')}
                            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                          >
                            <span className="text-lg">{showPasswords.newUser ? '🙈' : '👁️'}</span>
                          </button>
                        </div>
                        <p className={`text-xs mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                          پاسوۆرد دەبێت لانیکەم ٦ پیت بێت
                        </p>
                      </div>
                      
                      <div className="md:col-span-2 flex gap-3 pt-4">
                        <button
                          type="button"
                          onClick={() => setShowAddUser(false)}
                          className="flex-1 py-3 rounded-xl bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 font-semibold hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors flex items-center justify-center space-x-2 space-x-reverse"
                        >
                          <span className="text-lg">↩️</span>
                          <span>پاشگەزبوونەوە</span>
                        </button>
                        <button
                          type="submit"
                          disabled={loading}
                          className="flex-1 py-3 rounded-xl bg-green-500 text-white font-semibold hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center justify-center space-x-2 space-x-reverse"
                        >
                          {loading ? (
                            <>
                              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              <span>لە پەروەردەکردنە...</span>
                            </>
                          ) : (
                            <>
                              <span className="text-lg">✅</span>
                              <span>زیادکردنی بەکارهێنەر</span>
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Users List */}
                <div className="overflow-x-auto rounded-xl border-2 border-gray-200 dark:border-gray-700">
                  <table className="w-full">
                    <thead>
                      <tr className={`${darkMode ? 'bg-gray-700' : 'bg-gray-50'} border-b-2 dark:border-gray-600`}>
                        <th className="p-4 text-right text-sm font-bold text-gray-900 dark:text-gray-100">👤 ناو</th>
                        <th className="p-4 text-right text-sm font-bold text-gray-900 dark:text-gray-100">📧 ئیمەیڵ</th>
                       
                     
                        <th className="p-4 text-right text-sm font-bold text-gray-900 dark:text-gray-100">📅 کاتی دروستکردن</th>
                        <th className="p-4 text-right text-sm pr-[10em] font-bold text-gray-900 dark:text-gray-100">⚙️ کردارەکان</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(user => {
                        const roleInfo = getRoleInfo(user.role);
                        return (
                          <tr key={user.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                            <td className="p-4">
                              <div className="flex items-center space-x-3 space-x-reverse">
                                <span className="text-lg">👤</span>
                                <div>
                                  <span className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                    {user.name}
                                  </span>
                                  {user.id === currentUser?.id && (
                                    <span className="block text-xs text-blue-500 dark:text-blue-400 mt-1">(ئەم بەکارهێنەرە)</span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center space-x-2 space-x-reverse">
                                <span>📧</span>
                                <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                  {user.email}
                                </span>
                              </div>
                            </td>
                      
                       
                            <td className="p-4">
                              <div className="flex items-center space-x-2 space-x-reverse">
                                <span>📅</span>
                                <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                  {new Date(user.created_at).toLocaleDateString('ar-IQ')}
                                </span>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="flex gap-2 justify-end">
                                <button
                                  onClick={() => handleEditUser(user)}
                                  className="p-2 rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors flex items-center space-x-1 space-x-reverse"
                                  title="دەستکاری"
                                  disabled={user.id === currentUser?.id}
                                >
                                  <span>✏️</span>
                                  <span className="text-xs">دەستکاری</span>
                                </button>
                                <button
                                  onClick={() => handleDeleteUser(user.id)}
                                  className="p-2 rounded-lg bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-800 transition-colors flex items-center space-x-1 space-x-reverse"
                                  title="سڕینەوە"
                                  disabled={user.id === currentUser?.id}
                                >
                                  <span>🗑️</span>
                                  <span className="text-xs">سڕینەوە</span>
                                </button>
                              </div>
                              {user.id === currentUser?.id && (
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
                                  ناتوانیت خۆت دەستکاری بکەیت یان بسڕیتەوە
                                </p>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {/* Empty State */}
                  {users.length === 0 && (
                    <div className="text-center py-12">
                      <div className="flex flex-col items-center space-y-4">
                        <span className="text-6xl">👥</span>
                        <p className={`text-lg ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                          هیچ بەکارهێنەرێک نیە
                        </p>
                        <button
                          onClick={() => setShowAddUser(true)}
                          className="px-6 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-colors flex items-center space-x-2 space-x-reverse"
                        >
                          <span>➕</span>
                          <span>یەکەم بەکارهێنەر زیادبکە</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsLM;