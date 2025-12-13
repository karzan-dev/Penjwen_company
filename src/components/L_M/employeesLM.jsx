import React, { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';

// Beautiful Alert Component
const BeautifulAlert = ({ 
  type = 'success', 
  message, 
  onClose, 
  title,
  duration = 5000,
  icon 
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (duration) {
      const startTime = Date.now();
      const timer = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
        setProgress(remaining);
        
        if (elapsed >= duration) {
          clearInterval(timer);
          setIsVisible(false);
          setTimeout(() => onClose?.(), 300);
        }
      }, 50);

      return () => clearInterval(timer);
    }
  }, [duration, onClose]);

  const alertConfig = {
    success: {
      bg: 'bg-gradient-to-r from-green-500 to-emerald-600',
      border: 'border-green-400',
      text: 'text-white',
      icon: '✅',
      progress: 'bg-white'
    },
    error: {
      bg: 'bg-gradient-to-r from-red-500 to-rose-600',
      border: 'border-red-400',
      text: 'text-white',
      icon: '❌',
      progress: 'bg-white'
    },
    warning: {
      bg: 'bg-gradient-to-r from-yellow-500 to-amber-600',
      border: 'border-yellow-400',
      text: 'text-white',
      icon: '⚠️',
      progress: 'bg-white'
    },
    info: {
      bg: 'bg-gradient-to-r from-blue-500 to-cyan-600',
      border: 'border-blue-400',
      text: 'text-white',
      icon: 'ℹ️',
      progress: 'bg-white'
    }
  };

  const config = alertConfig[type];

  if (!isVisible) return null;

  return (
    <div className={`fixed top-4 right-4 z-[100] transform transition-all duration-300 ${
      isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
    }`}>
      <div className={`${config.bg} ${config.border} ${config.text} rounded-2xl shadow-2xl border p-4 min-w-80 max-w-md backdrop-blur-sm bg-opacity-95`}>
        <div className="flex items-start space-x-3 space-x-reverse">
          <div className="text-xl flex-shrink-0 mt-1">
            {icon || config.icon}
          </div>
          <div className="flex-1">
            {title && (
              <h3 className="font-bold text-sm mb-1">{title}</h3>
            )}
            <p className="text-sm leading-relaxed">{message}</p>
          </div>
          {onClose && (
            <button
              onClick={() => {
                setIsVisible(false);
                setTimeout(onClose, 300);
              }}
              className="flex-shrink-0 text-white hover:text-gray-200 transition-colors text-lg font-bold rounded-full w-6 h-6 flex items-center justify-center hover:bg-white hover:bg-opacity-20"
            >
              ✕
            </button>
          )}
        </div>
        {duration && (
          <div className="w-full bg-white bg-opacity-30 h-1 mt-3 rounded-full overflow-hidden">
            <div 
              className={`h-full ${config.progress} transition-all duration-300 ease-linear`}
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

// Confirmation Modal Component
const ConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "بەڵێ",
  cancelText = "نەخێر",
  type = "warning"
}) => {
  if (!isOpen) return null;

  const typeConfig = {
    warning: {
      icon: '⚠️',
      bg: 'bg-gradient-to-br from-orange-500 to-amber-600',
      button: 'bg-orange-500 hover:bg-orange-600'
    },
    danger: {
      icon: '🗑️',
      bg: 'bg-gradient-to-br from-red-500 to-rose-600',
      button: 'bg-red-500 hover:bg-red-600'
    },
    success: {
      icon: '✅',
      bg: 'bg-gradient-to-br from-green-500 to-emerald-600',
      button: 'bg-green-500 hover:bg-green-600'
    }
  };

  const config = typeConfig[type];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl max-w-md w-full transform transition-all duration-300 scale-100">
        <div className={`${config.bg} text-white p-6 rounded-t-3xl`}>
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="text-2xl">{config.icon}</div>
            <h3 className="text-xl font-bold">{title}</h3>
          </div>
        </div>
        
        <div className="p-6">
          <p className="text-gray-700 dark:text-gray-300 text-lg leading-relaxed">
            {message}
          </p>
          
          <div className="flex space-x-4 space-x-reverse mt-6">
            <button
              onClick={onConfirm}
              className={`flex-1 py-3 px-6 text-white rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 active:scale-95 ${config.button}`}
            >
              {confirmText}
            </button>
            <button
              onClick={onClose}
              className="flex-1 py-3 px-6 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 active:scale-95 hover:bg-gray-400 dark:hover:bg-gray-500"
            >
              {cancelText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const EmployeesLM = ({ user }) => {
  // States
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [selectedName, setSelectedName] = useState('all');
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedSalary, setSelectedSalary] = useState('all');
  const [filterSalary, setFilterSalary] = useState('all');
  
  // Alert states
  const [alert, setAlert] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  
  // Error states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [apiError, setApiError] = useState('');
  
  const [darkMode, setDarkMode] = useState(() => {
    const savedMode = localStorage.getItem("darkMode");
    return savedMode === "true";
  });

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    role: '',
    salary: '',
    joinDate: new Date().toISOString().split('T')[0],
    status: 'active',
    salaryReceived: false
  });

  const safeUser = user || { role: 'operator' };

  // ==================== OPTIMIZED API FUNCTIONS ====================

  // Centralized API calls with automatic state updates
  const api = {
    // Employees
    fetchEmployees: useCallback(async () => {
      try {
        setLoading(true);
        const res = await axios.get('https://bloks-lms.ct.ws/index.php/api/employeeslm');
        if (Array.isArray(res.data)) {
          setEmployees(res.data.sort((a, b) => b.id - a.id));
        }
      } catch (err) {
        console.error('هەڵە لە داگرتنی کارمەندان:', err);
        showAlert('error', 'نەتوانرا کارمەندان باربکرێن.', 'هەڵە');
      } finally {
        setLoading(false);
      }
    }, []),

    // Mutations with optimistic updates
    addEmployee: async (employeeData) => {
      const tempId = Date.now();
      const newEmployee = { ...employeeData, id: tempId };
      
      // Optimistic update
      setEmployees(prev => [newEmployee, ...prev]);
      
      try {
        const res = await axios.post('http://127.0.0.1:8000/api/employeeslm', employeeData);
        
        // Replace temporary employee with actual data
        setEmployees(prev => prev.map(emp => 
          emp.id === tempId ? res.data : emp
        ));
        
        return res.data;
      } catch (err) {
        // Rollback on error
        setEmployees(prev => prev.filter(emp => emp.id !== tempId));
        throw err;
      }
    },

    updateEmployee: async (employeeId, employeeData) => {
      const originalEmployees = [...employees];
      
      // Optimistic update
      setEmployees(prev => prev.map(emp =>
        emp.id === employeeId ? { ...emp, ...employeeData } : emp
      ));
      
      try {
        const res = await axios.put(
          `http://127.0.0.1:8000/api/employeeslm/${employeeId}`,
          employeeData
        );
        
        setEmployees(prev => prev.map(emp =>
          emp.id === employeeId ? res.data : emp
        ));
        
        return res.data;
      } catch (err) {
        // Rollback on error
        setEmployees(originalEmployees);
        throw err;
      }
    },

    deleteEmployee: async (employeeId) => {
      const originalEmployees = [...employees];
      
      // Optimistic update
      setEmployees(prev => prev.filter(emp => emp.id !== employeeId));
      
      try {
        await axios.delete(`http://127.0.0.1:8000/api/employeeslm/${employeeId}`);
      } catch (err) {
        // Rollback on error
        setEmployees(originalEmployees);
        throw err;
      }
    },

    toggleSalary: async (employeeId) => {
      const employee = employees.find(emp => emp.id === employeeId);
      const updatedSalaryReceived = !employee.salary_received;
      
      // Optimistic update
      setEmployees(prev => prev.map(emp =>
        emp.id === employeeId 
          ? { ...emp, salary_received: updatedSalaryReceived } 
          : emp
      ));
      
      try {
        await axios.patch(`http://127.0.0.1:8000/api/employeeslm/${employeeId}`, {
          salary_received: updatedSalaryReceived
        });
      } catch (err) {
        // Rollback on error
        setEmployees(prev => prev.map(emp =>
          emp.id === employeeId 
            ? { ...emp, salary_received: !updatedSalaryReceived } 
            : emp
        ));
        throw err;
      }
    }
  };

  // ==================== EFFECTS ====================
  const handleCancelForm = () => {
    setShowAddForm(false);
    setEditingEmployee(null);
    setFormData({
      name: '',
      phone: '',
      role: '',
      salary: '',
      joinDate: new Date().toISOString().split('T')[0],
      status: 'active',
      salaryReceived: false
    });
    setErrors({});
    setTouched({});
  };

  // Initial data loading
  useEffect(() => {
    api.fetchEmployees();
  }, [api.fetchEmployees]);

  // Dark mode effect
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("darkMode", "true");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("darkMode", "false");
    }
  }, [darkMode]);

  // ==================== ALERT FUNCTIONS ====================

  const showAlert = (type, message, title, duration = 5000) => {
    setAlert({ type, message, title, duration });
  };

  const showConfirmation = (title, message, onConfirm, type = "warning") => {
    setConfirmation({ title, message, onConfirm, type });
  };

  const handleCloseAlert = () => {
    setAlert(null);
  };

  const handleCloseConfirmation = () => {
    setConfirmation(null);
  };

  // ==================== VALIDATION FUNCTIONS ====================

  const validateField = async (name, value) => {
    const newErrors = { ...errors };
    
    switch (name) {
      case 'name':
        if (!value.trim()) {
          newErrors.name = 'ناوی کارمەند پێویستە';
        } else if (value.trim().length < 2) {
          newErrors.name = 'ناو پێویستە کەمتر نەبێت لە ٢ پیت';
        } else if (value.trim().length > 50) {
          newErrors.name = 'ناو پێویستە گەورەتر نەبێت لە ٥٠ پیت';
        } else {
          delete newErrors.name;
        }
        break;
        
      case 'phone':
        if (!value.trim()) {
          newErrors.phone = 'ژمارەی مۆبایل پێویستە';
        } else if (!/^07[0-9]{8,9}$/.test(value.replace(/\s/g, ''))) {
          newErrors.phone = 'ژمارەی مۆبایلێکی دروست بنووسە (٠٧٥٠١٢٣٤٥٦٧)';
        } else {
          delete newErrors.phone;
        }
        break;

      case 'role':
        if (!value.trim()) {
          newErrors.role = 'پۆستی کار پێویستە';
        } else if (value.trim().length < 2) {
          newErrors.role = 'پۆستی کار پێویستە کەمتر نەبێت لە ٢ پیت';
        } else if (value.trim().length > 50) {
          newErrors.role = 'پۆستی کار پێویستە گەورەتر نەبێت لە ٥٠ پیت';
        } else {
          delete newErrors.role;
        }
        break;
        
      case 'salary':
        if (!value) {
          newErrors.salary = 'موچە پێویستە';
        } else if (parseFloat(value) < 0) {
          newErrors.salary = 'موچە نابێت خەرجبێت';
        } else if (parseFloat(value) > 10000000) {
          newErrors.salary = 'موچە زۆر گەورەیە (زیاتر لە ١٠ ملیۆن)';
        } else if (isNaN(parseFloat(value))) {
          newErrors.salary = 'موچە پێویستە ژمارە بێت';
        } else {
          delete newErrors.salary;
        }
        break;
        
      case 'joinDate':
        if (!value) {
          newErrors.joinDate = 'بەرواری پەیوەندی پێویستە';
        } else {
          const selectedDate = new Date(value);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          
          if (selectedDate > today) {
            newErrors.joinDate = 'بەرواری پەیوەندی نابێت لە داهاتوو بێت';
          } else if (selectedDate < new Date('2000-01-01')) {
            newErrors.joinDate = 'بەرواری پەیوەندی نابێت کۆنتر بێت لە ساڵی ٢٠٠٠';
          } else {
            delete newErrors.joinDate;
          }
        }
        break;
        
      default:
        break;
    }
    
    setErrors(newErrors);
  };

  // ==================== EVENT HANDLERS ====================

  const handleInputChange = e => {
    const { name, value, type, checked } = e.target;
    const fieldValue = type === 'checkbox' ? checked : value;
    
    setFormData(prev => ({ ...prev, [name]: fieldValue }));
    
    if (touched[name]) {
      validateField(name, fieldValue);
    }
  };

  const handleBlur = async (e) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    await validateField(name, value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const allTouched = Object.keys(formData).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setTouched(allTouched);
    
    const validationPromises = Object.keys(formData).map(key => 
      validateField(key, formData[key])
    );
    
    await Promise.all(validationPromises);
    
    if (Object.keys(errors).length > 0) {
      const firstErrorField = document.querySelector('[data-error="true"]');
      if (firstErrorField) {
        firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      showAlert('warning', 'تکایە هەڵەکان چارەسەر بکە پێش ناردنی فۆرم', 'هەڵە لە فۆرم');
      return;
    }
    
    const payload = {
      ...formData,
      salary: parseFloat(formData.salary),
      salary_received: formData.salaryReceived ? 1 : 0
    };

    try {
      setApiError('');
      
      if (editingEmployee) {
        await api.updateEmployee(editingEmployee.id, payload);
        showAlert('success', 'کارمەند نوێکراوە بە سەرکەوتوویی!', 'سەرکەوتووبوون');
      } else {
        await api.addEmployee(payload);
        showAlert('success', 'کارمەند زیادکرا بە سەرکەوتوویی!', 'سەرکەوتووبوون');
      }

      setShowAddForm(false);
      setEditingEmployee(null);
      setFormData({
        name: '',
        phone: '',
        role: '',
        salary: '',
        joinDate: new Date().toISOString().split('T')[0],
        status: 'active',
        salaryReceived: false
      });
      setErrors({});
      setTouched({});
      
    } catch (err) {
      console.error('هەڵە لە زیادکردن/نوێکردنەوەی کارمەند:', err.response?.data || err.message);
      showAlert('error', 'هەڵەیەک ڕوویدا لە کاتی ناردنی فۆرم. تکایە دووبارە هەوڵبدەرەوە.', 'هەڵە');
    }
  };

  const handleSalaryToggle = async (employeeId) => {
    try {
      setApiError('');
      await api.toggleSalary(employeeId);
      
      const employee = employees.find(emp => emp.id === employeeId);
      const updatedSalaryReceived = !employee.salary_received;
      
      showAlert(
        'success', 
        `موچەی ${employee.name} ${updatedSalaryReceived ? 'وەرگیرا' : 'گەڕێندرایەوە'}`,
        'سەرکەوتووبوون'
      );
    } catch (err) {
      console.error('هەڵە لە گۆڕینی موچە:', err.response?.data || err.message);
      showAlert('error', 'نەتوانرا گۆڕینی موچە ئەنجام بدرێت.', 'هەڵە');
    }
  };

  const handleDelete = async (employeeId) => {
    const employee = employees.find(emp => emp.id === employeeId);
    showConfirmation(
      'سڕینەوەی کارمەند',
      `دڵنیای لە سڕینەوەی کارمەند "${employee.name}"؟ ئەم کارە گەڕانەوەی نییە.`,
      async () => {
        try {
          setApiError('');
          await api.deleteEmployee(employeeId);
          showAlert('success', 'کارمەند سڕایەوە بە سەرکەوتوویی!', 'سەرکەوتووبوون');
        } catch (err) {
          console.error('هەڵە لە سڕینەوەی کارمەند:', err.response?.data || err.message);
          showAlert('error', 'نەتوانرا کارمەند بسڕدرێتەوە.', 'هەڵە');
        }
      },
      'danger'
    );
  };

const handleEdit = (employee) => {
  setEditingEmployee(employee);
  setFormData({
    name: employee.name,
    phone: employee.phone,
    role: employee.role,
    salary: employee.salary.toString(),
    joinDate: employee.join_date || employee.joinDate,
    status: employee.status,
    salaryReceived: employee.salary_received || employee.salaryReceived,
  });
  setErrors({});
  setTouched({});
  setShowAddForm(true);

  // 👇 Scroll to top smoothly
  window.scrollTo({ top: 0, behavior: "smooth" });
};


  // ==================== HELPER FUNCTIONS ====================

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-IQ');
  };

  // Get unique values for dropdowns
  const uniqueNames = useMemo(() => {
    const names = employees.map(emp => emp.name).filter(Boolean);
    return [...new Set(names)].sort();
  }, [employees]);

  const uniqueRoles = useMemo(() => {
    const roles = employees.map(emp => emp.role).filter(Boolean);
    return [...new Set(roles)].sort();
  }, [employees]);

  const uniqueSalaries = useMemo(() => {
    const salaries = employees.map(emp => emp.salary).filter(Boolean);
    return [...new Set(salaries)].sort((a, b) => a - b);
  }, [employees]);

  // ==================== FILTER FUNCTIONS ====================

  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      // Filter by name
      const matchesName = selectedName === 'all' || emp.name === selectedName;
      
      // Filter by role
      const matchesRole = selectedRole === 'all' || emp.role === selectedRole;
      
      // Filter by salary amount
      const matchesSalaryAmount = selectedSalary === 'all' || emp.salary.toString() === selectedSalary;
      
      // Filter by salary received status
      const matchesSalaryStatus =
        filterSalary === 'all' ||
        (filterSalary === 'received' && emp.salary_received) ||
        (filterSalary === 'not-received' && !emp.salary_received);

      return matchesName && matchesRole && matchesSalaryAmount && matchesSalaryStatus;
    });
  }, [employees, selectedName, selectedRole, selectedSalary, filterSalary]);

  // Clear all filters
  const clearFilters = () => {
    setSelectedName('all');
    setSelectedRole('all');
    setSelectedSalary('all');
    setFilterSalary('all');
  };

  // ==================== RENDER ====================

  return (
    <div className={`min-h-screen ${darkMode ? 'bg-gray-900' : 'bg-gray-50'} transition-colors duration-300`}>
      {/* Beautiful Alert */}
      {alert && (
        <BeautifulAlert
          type={alert.type}
          message={alert.message}
          title={alert.title}
          duration={alert.duration}
          onClose={handleCloseAlert}
        />
      )}

      {/* Confirmation Modal */}
      {confirmation && (
        <ConfirmationModal
          isOpen={!!confirmation}
          onClose={handleCloseConfirmation}
          onConfirm={() => {
            confirmation.onConfirm();
            handleCloseConfirmation();
          }}
          title={confirmation.title}
          message={confirmation.message}
          type={confirmation.type}
        />
      )}

      <div className="space-y-6 xl:pr-[17em] pt-24 lg:pr-[17em] p-3 z-10">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        
        
        </div>

        {/* Add/Edit Form with Error Handling */}
       
          <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'} rounded-2xl p-6 shadow-xl border transition-all duration-300`}>
            <div className="flex justify-between items-center mb-6">
              <h2 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                {editingEmployee ? 'دەستکاری کارمەند' : 'زیادکردنی کارمەندی نوێ'}
              </h2>
           
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Name Field */}
                <div>
                  <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    ناوی تەواو *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    required
                    data-error={!!errors.name}
                    className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 ${
                      darkMode 
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' 
                        : 'bg-white border-gray-300'
                    } ${
                      errors.name 
                        ? 'border-red-500 ring-2 ring-red-200 dark:ring-red-900' 
                        : touched.name && !errors.name && formData.name
                          ? 'border-green-500 ring-2 ring-green-200 dark:ring-green-900'
                          : ''
                    }`}
                    placeholder="ناوی کارمەند"
                  />
                  {errors.name && (
                    <div className="flex items-center mt-1 text-red-600 dark:text-red-400 text-xs">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {errors.name}
                    </div>
                  )}
                </div>

                {/* Phone Field */}
                <div>
                  <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    ژمارەی مۆبایل *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    required
                    data-error={!!errors.phone}
                    className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 ${
                      darkMode 
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' 
                        : 'bg-white border-gray-300'
                    } ${
                      errors.phone 
                        ? 'border-red-500 ring-2 ring-red-200 dark:ring-red-900' 
                        : touched.phone && !errors.phone && formData.phone
                          ? 'border-green-500 ring-2 ring-green-200 dark:ring-green-900'
                          : ''
                    }`}
                    placeholder="07501234567"
                  />
                  {errors.phone && (
                    <div className="flex items-center mt-1 text-red-600 dark:text-red-400 text-xs">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {errors.phone}
                    </div>
                  )}
                </div>

                {/* Role Field */}
                <div>
                  <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    پۆستی کار *
                  </label>
                  <input
                    type="text"
                    name="role"
                    value={formData.role}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    required
                    data-error={!!errors.role}
                    className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 ${
                      darkMode 
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' 
                        : 'bg-white border-gray-300'
                    } ${
                      errors.role 
                        ? 'border-red-500 ring-2 ring-red-200 dark:ring-red-900' 
                        : touched.role && !errors.role && formData.role
                          ? 'border-green-500 ring-2 ring-green-200 dark:ring-green-900'
                          : ''
                    }`}
                    placeholder="پۆستی کار"
                  />
                  {errors.role && (
                    <div className="flex items-center mt-1 text-red-600 dark:text-red-400 text-xs">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {errors.role}
                    </div>
                  )}
                </div>

                {/* Salary Field */}
             <div>
  <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
    موچەی مانگانە (دینار) *
  </label>

  <input
    type="text"
    name="salary"
    value={
      formData.salary
        ? new Intl.NumberFormat().format(formData.salary.replace(/,/g, ''))
        : ''
    }
    onChange={(e) => {
      let rawValue = e.target.value.replace(/,/g, ''); // سڕینەوەی کۆما
      if (/^\d*$/.test(rawValue)) { // تەنها ژمارە ڕێگەپێدراوە
        handleInputChange({
          target: { name: 'salary', value: rawValue }
        });
      }
    }}
    onBlur={handleBlur}
    required
    placeholder="400,000"
    className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 ${
      darkMode 
        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' 
        : 'bg-white border-gray-300'
    } ${
      errors.salary 
        ? 'border-red-500 ring-2 ring-red-200 dark:ring-red-900' 
        : touched.salary && !errors.salary && formData.salary
          ? 'border-green-500 ring-2 ring-green-200 dark:ring-green-900'
          : ''
    }`}
  />

  {errors.salary && (
    <div className="flex items-center mt-1 text-red-600 dark:text-red-400 text-xs">
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
      </svg>
      {errors.salary}
    </div>
  )}
</div>


                {/* Join Date Field */}
                <div>
                  <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    بەرواری پەیوەندی *
                  </label>
                  <input
                    type="date"
                    name="joinDate"
                    value={formData.joinDate}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    required
                    data-error={!!errors.joinDate}
                    className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 ${
                      darkMode 
                        ? 'bg-gray-700 border-gray-600 text-white' 
                        : 'bg-white border-gray-300'
                    } ${
                      errors.joinDate 
                        ? 'border-red-500 ring-2 ring-red-200 dark:ring-red-900' 
                        : touched.joinDate && !errors.joinDate && formData.joinDate
                          ? 'border-green-500 ring-2 ring-green-200 dark:ring-green-900'
                          : ''
                    }`}
                  />
                  {errors.joinDate && (
                    <div className="flex items-center mt-1 text-red-600 dark:text-red-400 text-xs">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {errors.joinDate}
                    </div>
                  )}
                </div>

                {/* Salary Received Checkbox */}
           
              </div>

              {/* Form Submission Buttons */}
              <div className="flex space-x-4 space-x-reverse">
                <button
                  type="submit"
                  disabled={Object.keys(errors).length > 0}
                  className={`flex-1 py-3 px-6 rounded-xl focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-300 transform hover:scale-105 active:scale-95 ${
                    Object.keys(errors).length > 0
                      ? 'bg-gray-400 cursor-not-allowed text-gray-200'
                      : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg'
                  }`}
                >
                  {editingEmployee ? 'نوێکردنەوە' : 'زیادکردن'}
                </button>
               <button
    type="button"
    onClick={handleCancelForm}
    className={`px-6 py-3 border rounded-xl transition-all duration-300 transform hover:scale-105 active:scale-95 ${
      darkMode 
        ? 'border-gray-600 text-gray-300 hover:bg-gray-700' 
        : 'border-gray-300 text-gray-700 hover:bg-gray-50'
    }`}
  >
    پاشگەزبوونەوە
  </button>

              </div>

              {/* Form Status Summary */}
              {Object.keys(errors).length > 0 && (
                <div className="p-4 bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 border-2 border-red-200 dark:border-red-800 rounded-2xl shadow-lg">
                  <div className="flex items-center text-red-700 dark:text-red-400 space-x-3 space-x-reverse">
                    <div className="p-2 bg-red-100 dark:bg-red-800/50 rounded-full">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div>
                      <span className="font-bold text-lg">هەڵە لە فۆرم</span>
                      <p className="text-sm mt-1">تکایە هەڵەکان چارەسەر بکە پێش ناردنی فۆرم</p>
                    </div>
                  </div>
                  <ul className="mt-3 text-sm text-red-600 dark:text-red-400 list-disc mr-6 space-y-2 bg-white dark:bg-gray-800/50 p-3 rounded-xl">
                    {Object.values(errors).map((error, index) => (
                      <li key={index} className="flex items-center space-x-2 space-x-reverse">
                        <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                        <span>{error}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </form>
          </div>
        

        {/* Search and Filter Section */}
       
          
        {/* Employees Table */}
      




      <div className={`${darkMode ? 'text-gray-100 border-gray-700' : 'bg-white'} rounded-2xl shadow-xl border overflow-hidden transition-all duration-300`}>
  <div className={`p-4 md:p-6 border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div>
        <h2 className="text-lg font-semibold">لیستی کارمەندان</h2>
      </div>
    </div>
  </div>
  
  {/* Filters Section - Responsive */}
  <div className={`p-4 md:p-6 transition-all duration-300 ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Name Filter */}
      <div className="sm:col-span-2 lg:col-span-1">
        <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
          فلتەر بە ناو
        </label>
        <select
          value={selectedName}
          onChange={(e) => setSelectedName(e.target.value)}
          className={`w-full p-3 border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 text-sm md:text-base`}
        >
          <option value="all">هەموو ناوەکان</option>
          {uniqueNames.map(name => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
      </div>

      {/* Role Filter */}
      <div className="sm:col-span-2 lg:col-span-1">
        <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
          فلتەر بە پۆستی کار
        </label>
        <select
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value)}
          className={`w-full p-3 border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 text-sm md:text-base`}
        >
          <option value="all">هەموو پۆستەکان</option>
          {uniqueRoles.map(role => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>
      </div>

      {/* Salary Amount Filter */}
      <div className="sm:col-span-2 lg:col-span-1">
        <label className={`block text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
          فلتەر بە موچە
        </label>
        <select
          value={selectedSalary}
          onChange={(e) => setSelectedSalary(e.target.value)}
          className={`w-full p-3 border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 text-sm md:text-base`}
        >
          <option value="all">هەموو موچەکان</option>
          {uniqueSalaries.map(salary => (
            <option key={salary} value={salary.toString()}>
              {parseInt(salary).toLocaleString()} د.
            </option>
          ))}
        </select>
      </div>

      {/* Clear Filters Button - Now properly positioned */}
      <div className="sm:col-span-2 lg:col-span-1 flex items-end">
        <button
          onClick={clearFilters}
          className={`w-full md:w-auto px-4 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 text-sm md:text-base ${
            darkMode 
              ? 'bg-gray-600 text-gray-300 hover:bg-gray-500' 
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          پاککردنەوەی هەموو فلتەرەکان
        </button>
      </div>
    </div>

    {/* Results Count - Responsive */}
    <div className="mt-4 text-center">
      <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
        {filteredEmployees.length} کارمەند لە کۆی {employees.length}
      </span>
    </div>
  </div>

  {/* Table Section - Responsive */}
  <div className="overflow-x-auto">
    <table className="w-full min-w-[400px]">
      <thead>
        <tr className={`${darkMode ? 'bg-gray-700' : 'bg-gray-50'} border-b ${darkMode ? 'border-gray-600' : 'border-gray-200'}`}>
          <th className={`p-3 md:p-4 text-right text-xs md:text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>ناو</th>
          <th className={`p-3 md:p-4 text-right text-xs md:text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>پۆستی کار</th>
          <th className={`p-3 md:p-4 text-right text-xs md:text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>موچە</th>
          <th className={`p-3 hidden md:block md:p-4 text-right text-xs md:text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>بەرواری پەیوەندی</th>
          <th className={`p-3 md:p-4 text-right text-xs md:text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>کردارەکان</th>
        </tr>
      </thead>
      <tbody>
        {filteredEmployees.map(employee => (
          <tr key={employee.id} className={`border-b ${darkMode ? 'border-gray-700 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'} transition-all duration-300`}>
            <td className="p-3 md:p-4">
              <div>
                <p className={`font-medium text-sm md:text-base ${darkMode ? 'text-white' : 'text-gray-900'}`}>{employee.name}</p>
                <p className={`text-xs md:text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{employee.phone}</p>
                 
              <span className={`text-xs md:hidden block md:text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                {formatDate(employee.join_date || employee.joinDate)}
              </span>
            
              </div>
            </td>
            <td className="p-3 md:p-4">
              <span className={`inline-flex items-center px-2 md:px-3 py-1 rounded-full text-xs md:text-sm font-medium ${darkMode ? 'bg-blue-900 text-blue-200' : 'bg-blue-100 text-blue-800'}`}>
                {employee.role}
              </span>
            </td>
            <td className="p-3 md:p-4">
              <span className={`font-medium text-sm md:text-base ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                {(Number(employee.salary) || 0).toLocaleString()} د.
              </span>
            </td>
            <td className="p-3 md:p-4 hidden md:block">
              <span className={`text-xs md:text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                {formatDate(employee.join_date || employee.joinDate)}
              </span>
            </td>
            <td className="p-4 md:p-4">
              <div className="flex items-center space-x-2 space-x-reverse">
                <button
                  onClick={() => handleEdit(employee)}
                  className={`text-blue-600 hover:text-blue-800 p-1 md:p-2 rounded-lg ${darkMode ? 'hover:bg-gray-600' : 'hover:bg-blue-50'} transition-all duration-300 transform hover:scale-110 text-base`}
                  title="دەستکاری"
                >
                  ✏️
                </button>
                <button
                  onClick={() => handleDelete(employee.id)}
                  className={`text-red-600 hover:text-red-800 p-1 md:p-2 rounded-lg ${darkMode ? 'hover:bg-gray-600' : 'hover:bg-red-50'} transition-all duration-300 transform hover:scale-110 text-base`}
                  title="سڕینەوە"
                >
                  🗑️
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>

  {/* Empty State - Responsive */}
  {filteredEmployees.length === 0 && (
    <div className={`text-center py-8 md:py-12 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
      <div className="text-3xl md:text-4xl mb-3 md:mb-4">👥</div>
      <p className="text-sm md:text-base">هیچ کارمەندێک نەدۆزرایەوە</p>
      {employees.length > 0 && (
        <p className="text-xs md:text-sm mt-1 md:mt-2">سعی بکە فلتەرەکان بگۆڕیت</p>
      )}
    </div>
  )}
</div>
      </div>
    </div>
  );
};

export default EmployeesLM;