import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const ExpenseFormLM = () => {
  const [formData, setFormData] = useState({
    category: '',
    amount: '',
    quantity: '',
    unit: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    receipt: '',
    companyName: ''
  });

  // Company search functionality states
  const [companySearch, setCompanySearch] = useState('');
  const [companySuggestions, setCompanySuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [existingCompanies, setExistingCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);

  const [activeTab, setActiveTab] = useState('expenses');
  const [expenses, setExpenses] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [showExpenseInputs, setShowExpenseInputs] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ show: false, message: '', type: 'success' });
  const [editingExpense, setEditingExpense] = useState(null);
  const [viewingImage, setViewingImage] = useState(null);
  
  // Filter states
  const [filterDate, setFilterDate] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterAmount, setFilterAmount] = useState('');
  const [filterPaymentType, setFilterPaymentType] = useState(''); // New payment type filter
  
  // Employee filter states
  const [filterEmployeeName, setFilterEmployeeName] = useState('');
  const [filterSalaryStatus, setFilterSalaryStatus] = useState('');
  
  // Payment type state - Changed default to "واسڵ کراوە"
  const [paymentType, setPaymentType] = useState('واسڵ کراوە');

  // Pagination states
  const [expensesPagination, setExpensesPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    perPage: 10
  });

  const [employeesPagination, setEmployeesPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    perPage: 10
  });

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [darkMode, setDarkMode] = useState(() => {
    const savedMode = localStorage.getItem("darkMode");
    return savedMode === "true";
  });

  // Safe array check for rendering
  const safeExpenses = Array.isArray(expenses) ? expenses : [];
  const safeEmployees = Array.isArray(employees) ? employees : [];

  // Get unique employee names for dropdown
  const uniqueEmployeeNames = [...new Set(safeEmployees.map(employee => employee.name))].filter(Boolean);

  // Alert system
  const showAlert = (message, type = 'success', duration = 4000) => {
    setAlert({ show: true, message, type });
    setTimeout(() => {
      setAlert(prev => ({ ...prev, show: false }));
    }, duration);
  };

  const deleteReceiptImage = async () => {
    if (formData.receipt && !editingExpense) {
      try {
        await axios.delete('http://127.0.0.1:8000/api/delete-imagelm', {
          data: { filename: formData.receipt }
        });
        console.log('Deleted image on refresh:', formData.receipt);
      } catch (error) {
        console.error('Error deleting image on refresh:', error);
      }
    }
  };

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      deleteReceiptImage();
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [formData.receipt]);

  // Auto-hide alert
  useEffect(() => {
    if (alert.show) {
      const timer = setTimeout(() => {
        setAlert(prev => ({ ...prev, show: false }));
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [alert.show]);

  // Fetch existing companies from expenses
  const fetchExistingCompanies = async () => {
    try {
      setLoadingCompanies(true);
      const response = await axios.get('http://127.0.0.1:8000/api/expenseslm');
      
      let expensesData = [];
      
      if (Array.isArray(response.data)) {
        expensesData = response.data;
      } else if (response.data && Array.isArray(response.data.data)) {
        expensesData = response.data.data;
      } else if (response.data && Array.isArray(response.data.expenses)) {
        expensesData = response.data.expenses;
      } else if (response.data && typeof response.data === 'object') {
        const possibleArray = Object.values(response.data).find(item => Array.isArray(item));
        if (possibleArray) {
          expensesData = possibleArray;
        }
      }
      
      // Extract unique company names
      const companies = [...new Set(expensesData
        .map(expense => expense.companyName)
        .filter(name => name && name.trim() !== '')
      )].sort();
      
      setExistingCompanies(companies);
    } catch (error) {
      console.error('Error fetching companies:', error);
    } finally {
      setLoadingCompanies(false);
    }
  };

  // Fetch expenses from API with pagination
  const fetchExpenses = async (page = 1, filters = {}) => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params = new URLSearchParams({
        page: page.toString(),
        per_page: expensesPagination.perPage.toString(),
        ...filters
      });

      const response = await axios.get(`http://127.0.0.1:8000/api/expenseslm?${params}`);
      
      let expensesData = [];
      let paginationInfo = {
        currentPage: 1,
        totalPages: 1,
        totalItems: 0
      };

      // Handle different response formats
      if (response.data && response.data.data) {
        // Laravel paginated response
        expensesData = response.data.data;
        paginationInfo = {
          currentPage: response.data.current_page || 1,
          totalPages: response.data.last_page || 1,
          totalItems: response.data.total || 0
        };
      } else if (Array.isArray(response.data)) {
        // Simple array response
        expensesData = response.data;
        paginationInfo = {
          currentPage: 1,
          totalPages: 1,
          totalItems: response.data.length
        };
      } else if (response.data && Array.isArray(response.data.expenses)) {
        // Custom format with expenses array
        expensesData = response.data.expenses;
        paginationInfo = {
          currentPage: response.data.current_page || 1,
          totalPages: response.data.last_page || 1,
          totalItems: response.data.total || 0
        };
      }
      
      setExpenses(expensesData || []);
      setExpensesPagination(prev => ({
        ...prev,
        ...paginationInfo
      }));
    } catch (error) {
      console.error('Error fetching expenses:', error);
      showAlert('هەڵە لە هێنانی مەسرەفەکان', 'error');
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch employees from API with pagination
  const fetchEmployees = async (page = 1, filters = {}) => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params = new URLSearchParams({
        page: page.toString(),
        per_page: employeesPagination.perPage.toString(),
        ...filters
      });

      const response = await axios.get(`http://127.0.0.1:8000/api/employees/searchlm?${params}`);
      
      let employeesData = [];
      let paginationInfo = {
        currentPage: 1,
        totalPages: 1,
        totalItems: 0
      };

      // Handle different response formats
      if (response.data && response.data.data) {
        // Laravel paginated response
        employeesData = response.data.data;
        paginationInfo = {
          currentPage: response.data.current_page || 1,
          totalPages: response.data.last_page || 1,
          totalItems: response.data.total || 0
        };
      } else if (Array.isArray(response.data)) {
        // Simple array response
        employeesData = response.data;
        paginationInfo = {
          currentPage: 1,
          totalPages: 1,
          totalItems: response.data.length
        };
      } else if (response.data && Array.isArray(response.data.employees)) {
        // Custom format with employees array
        employeesData = response.data.employees;
        paginationInfo = {
          currentPage: response.data.current_page || 1,
          totalPages: response.data.last_page || 1,
          totalItems: response.data.total || 0
        };
      }
      
      setEmployees(employeesData || []);
      setEmployeesPagination(prev => ({
        ...prev,
        ...paginationInfo
      }));
    } catch (error) {
      console.error('Error fetching employees:', error);
      showAlert('هەڵە لە هێنانی کارمەندان', 'error');
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch data on component mount
  useEffect(() => {
    fetchExpenses();
    fetchEmployees();
    fetchExistingCompanies();
  }, []);

  // Update company suggestions based on search input
  useEffect(() => {
    if (companySearch.trim() === '') {
      setCompanySuggestions(existingCompanies.slice(0, 5));
    } else {
      const filtered = existingCompanies.filter(company =>
        company.toLowerCase().includes(companySearch.toLowerCase())
      );
      setCompanySuggestions(filtered.slice(0, 5));
    }
  }, [companySearch, existingCompanies]);

  // Filter expenses when filters change - Now using server-side filtering
  useEffect(() => {
    const filters = {};
    
    if (filterDate) filters.date = filterDate;
    if (filterCategory) filters.category = filterCategory;
    if (filterPaymentType) filters.payment_type = filterPaymentType;
    
    fetchExpenses(1, filters);
  }, [filterDate, filterCategory, filterPaymentType]);

  // Filter employees when filters change - Now using server-side filtering
  useEffect(() => {
    const filters = {};
    
    if (filterEmployeeName) filters.name = filterEmployeeName;
    if (filterSalaryStatus) filters.salary_status = filterSalaryStatus;
    
    fetchEmployees(1, filters);
  }, [filterEmployeeName, filterSalaryStatus]);

  // Reset expense filters function
  const resetExpenseFilters = () => {
    setFilterDate('');
    setFilterCategory('');
    setFilterPaymentType('');
    fetchExpenses(1); // Reset to first page without filters
  };

  // Reset employee filters function
  const resetEmployeeFilters = () => {
    setFilterEmployeeName('');
    setFilterSalaryStatus('');
    fetchEmployees(1); // Reset to first page without filters
  };

  // Pagination handlers
  const handleExpensesPageChange = (newPage) => {
    const filters = {};
    if (filterDate) filters.date = filterDate;
    if (filterCategory) filters.category = filterCategory;
    if (filterPaymentType) filters.payment_type = filterPaymentType;
    
    fetchExpenses(newPage, filters);
  };

  const handleEmployeesPageChange = (newPage) => {
    const filters = {};
    if (filterEmployeeName) filters.name = filterEmployeeName;
    if (filterSalaryStatus) filters.salary_status = filterSalaryStatus;
    
    fetchEmployees(newPage, filters);
  };

  // Items per page change handlers
  const handleExpensesPerPageChange = (newPerPage) => {
    setExpensesPagination(prev => ({
      ...prev,
      perPage: newPerPage,
      currentPage: 1
    }));
    
    const filters = {};
    if (filterDate) filters.date = filterDate;
    if (filterCategory) filters.category = filterCategory;
    if (filterPaymentType) filters.payment_type = filterPaymentType;
    
    fetchExpenses(1, { ...filters, per_page: newPerPage });
  };

  const handleEmployeesPerPageChange = (newPerPage) => {
    setEmployeesPagination(prev => ({
      ...prev,
      perPage: newPerPage,
      currentPage: 1
    }));
    
    const filters = {};
    if (filterEmployeeName) filters.name = filterEmployeeName;
    if (filterSalaryStatus) filters.salary_status = filterSalaryStatus;
    
    fetchEmployees(1, { ...filters, per_page: newPerPage });
  };

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("darkMode", "true");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("darkMode", "false");
    }
  }, [darkMode]);

  // Measurement units
  const measurementUnits = [
    { id: 1, name: 'تەن', symbol: 'تەن' },
    { id: 2, name: 'کیلۆ گرام', symbol: 'کیلۆ' },
    { id: 3, name: 'لیتر', symbol: 'لیتر' },
    { id: 4, name: 'مەتر', symbol: 'مەتر' },
    { id: 5, name: 'دانە', symbol: 'دانە' },
  ];

  // Initialize camera
  const initializeCamera = async () => {
    try {
      setCameraError('');

      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          streamRef.current = stream;
        }
      } else {
        console.error("Camera API not supported or requires HTTPS connection.");
        setCameraError("کامێرا پشتیوانی ناکرێت یان پێویستە سەیری وێبەکە بکەیت لەسەر HTTPS");
        showAlert("کامێرا پشتیوانی ناکرێت یان پێویستە سەیری وێبەکە بکەیت لەسەر HTTPS", "error");
      }
    } catch (error) {
      console.error("Error accessing camera:", error);
      setCameraError("کامێرا بەردەست نیە یان ڕێپێدان نەدراوە");
      showAlert("کامێرا بەردەست نیە یان ڕێپێدان نەدراوە", "error");
    }
  };

  // Start camera when showCamera becomes true
  useEffect(() => {
    if (showCamera) {
      initializeCamera();
    } else {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    }
  }, [showCamera]);

  // Function to save image to public folder
  const saveImageToPublicFolder = async (imageDataUrl, filename) => {
  try {
    // Convert base64 URL → Blob
    const response = await fetch(imageDataUrl);
    const blob = await response.blob();

    // Create formData with correct field name
    const formData = new FormData();
    formData.append('image_lm', blob, filename); // <-- SAME name as Laravel expects
    formData.append('filename', filename);

    // Send request to Laravel API
    const saveResponse = await axios.post(
      'http://127.0.0.1:8000/api/save-imagelm',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    if (saveResponse.data.success) {
      console.log('✅ Image saved:', saveResponse.data.url);
      return saveResponse.data.filename;
    } else {
      throw new Error(saveResponse.data.message || 'Failed to save image');
    }
  } catch (error) {
    console.error('❌ Error saving image:', error);

    // Backup in localStorage if upload fails
    const savedPhotos = JSON.parse(localStorage.getItem('expenseReceipts') || '{}');
    savedPhotos[filename] = imageDataUrl;
    localStorage.setItem('expenseReceipts', JSON.stringify(savedPhotos));

    return filename;
  }
};


  const capturePhoto = async () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const photoDataUrl = canvas.toDataURL('image/jpeg');
      
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `receipt-${timestamp}.jpg`;
      
      try {
        await saveImageToPublicFolder(photoDataUrl, filename);
        
        setFormData(prev => ({
          ...prev,
          receipt: filename
        }));
        
        setShowCamera(false);
        showAlert('وێنە بە سەرکەوتوویی گیرا', 'success');
        
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }
      } catch (error) {
        showAlert(error.message, 'error');
      }
    }
  };

  const categories = [
   
  
    { id: 4, name: 'ئامێرەکان', icon: '🛠️' },
    { id: 5, name: 'گاز', icon: '🔥' },
    { id: 6, name: 'هادۆرۆلیک و ڕۆن', icon: '⛽' },
    { id: 7, name: 'جۆراوو جۆر', icon: '📦' }
  ];

  // Handle company search input change
  const handleCompanySearchChange = (e) => {
    const value = e.target.value;
    setCompanySearch(value);
    setFormData(prev => ({
      ...prev,
      companyName: value
    }));
    setShowSuggestions(true);
  };

  // Handle company selection from suggestions
  const handleCompanySelect = (company) => {
    setCompanySearch(company);
    setFormData(prev => ({
      ...prev,
      companyName: company
    }));
    setShowSuggestions(false);
  };

  // Handle adding new company
  const handleAddNewCompany = () => {
    if (companySearch.trim() !== '') {
      const newCompany = companySearch.trim();
      
      if (!existingCompanies.includes(newCompany)) {
        setExistingCompanies(prev => [...prev, newCompany].sort());
      }
      
      setFormData(prev => ({
        ...prev,
        companyName: newCompany
      }));
      setShowSuggestions(false);
      
      showAlert(`کۆمپانیای "${newCompany}" زیادکرا`, 'success');
    }
  };

  const handleCategorySelect = (categoryName) => {
    setSelectedCategory(categoryName);
    setFormData(prev => ({
      ...prev,
      category: categoryName
    }));
    setShowExpenseInputs(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Function to get image URL from public folder
  const getImageUrl = (filename) => {
    if (!filename) return null;
    return `http://127.0.0.1:8000/image_lm/${filename}`;
  };

  // Submit expense to API
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      
      // Validate required fields including company name
      if (!formData.category || !formData.amount || !formData.date || !formData.companyName.trim()) {
        showAlert('تکایە هەموو خانە پێویستەکان پڕ بکەرەوە', 'warning');
        return;
      }

      // Add payment type to form data
      const submitData = {
        ...formData,
        payment_type: paymentType,
        companyName: formData.companyName.trim()
      };

      if (editingExpense) {
        const response = await axios.put(`http://127.0.0.1:8000/api/expenseslm/${editingExpense.id}`, submitData);
        const updatedExpense = response.data?.data || response.data;
        
        setExpenses(prev => prev.map(exp => 
          exp.id === editingExpense.id ? updatedExpense : exp
        ));
        
        setEditingExpense(null);
        showAlert('مەسرەف بە سەرکەوتوویی نوێکرایەوە', 'success');
      } else {
        const response = await axios.post('http://127.0.0.1:8000/api/expenseslm', submitData);
        
        let newExpense = response.data;
        if (response.data && response.data.data) {
          newExpense = response.data.data;
        } else if (response.data && response.data.expense) {
          newExpense = response.data.expense;
        }
        
        setExpenses(prev => {
          const currentExpenses = Array.isArray(prev) ? prev : [];
          return [...currentExpenses, newExpense];
        });
        showAlert('مەسرەف بە سەرکەوتوویی زیادکرا', 'success');
      }
      
      // Refresh companies list
      fetchExistingCompanies();
      
      // Reset form
      setFormData({
        category: '',
        amount: '',
        quantity: '',
        unit: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
        receipt: '',
        companyName: ''
      });
      setCompanySearch('');
      setShowExpenseInputs(false);
      setSelectedCategory('');
      setPaymentType('واسڵ کراوە'); // Reset to default
      
    } catch (error) {
      console.error('Error submitting expense:', error);
      if (error.response?.status === 422) {
        showAlert('تکایە زانیارییەکان پشکنە و دووبارە هەوڵبەرەوە', 'error');
      } else {
        showAlert('هەڵە لە ناردنی مەسرەف', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  // Edit expense function
  const handleEdit = (expense) => {
    setEditingExpense(expense);
    setFormData({
      category: expense.category || '',
      amount: expense.amount || '',
      quantity: expense.quantity || '',
      unit: expense.unit || '',
      description: expense.description || '',
      date: expense.date || new Date().toISOString().split('T')[0],
      receipt: expense.receipt || '',
      companyName: expense.companyName || ''
    });
    setCompanySearch(expense.companyName || '');
    setSelectedCategory(expense.category || '');
    setPaymentType(expense.payment_type || 'واسڵ کراوە'); // Default to "واسڵ کراوە"
    setShowExpenseInputs(true);
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showAlert('مەسرەف بۆ دەستکاری کردن ئامادەکرا', 'info');
  };

  // Cancel edit function
  const handleCancelEdit = () => {
    setEditingExpense(null);
    setFormData({
      category: '',
      amount: '',
      quantity: '',
      unit: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      receipt: '',
      companyName: ''
    });
    setCompanySearch('');
    setShowExpenseInputs(false);
    setSelectedCategory('');
    setPaymentType('واسڵ کراوە'); // Reset to default
    showAlert('دەستکاری کردن هەڵوەشایەوە', 'info');
  };

  // View image function
  const handleViewImage = (receiptFilename) => {
    if (!receiptFilename) {
      showAlert('وێنە بەردەست نیە', 'warning');
      return;
    }
    
    const imageUrl = getImageUrl(receiptFilename);
    
    if (imageUrl) {
      setViewingImage(imageUrl);
    } else {
      showAlert('وێنە نەدۆزرایەوە', 'error');
    }
  };

  // Toggle salary received status
  const toggleSalaryReceived = async (employeeId, currentStatus) => {
    try {
      setLoading(true);
      
      const response = await axios.put(`http://127.0.0.1:8000/api/employeeslm/${employeeId}`, {
        salary_received: !currentStatus
      });
      
      const updatedEmployee = response.data?.data || response.data;
      
      setEmployees(prev => 
        prev.map(employee => 
          employee.id === employeeId ? updatedEmployee : employee
        )
      );
      
      showAlert(
        !currentStatus ? 'موچە وەرگیرا' : 'موچە وەرنەگیرا',
        'success'
      );
    } catch (error) {
      console.error('Error updating salary status:', error);
      showAlert('هەڵە لە نوێکردنەوەی دۆخی موچە', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (editingExpense) {
      handleCancelEdit();
    } else {
      setFormData({
        category: '',
        amount: '',
        quantity: '',
        unit: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
        receipt: '',
        companyName: ''
      });
      setCompanySearch('');

      try {
        if (formData.receipt) {
          await axios.delete('http://127.0.0.1:8000/api/delete-imagelm', {
            data: { filename: formData.receipt }
          });
          console.log("Deleted image:", formData.receipt);
          showAlert('وێنە سڕایەوە', 'info');
        }
      } catch (error) {
        console.error('Error deleting image:', error);
        showAlert('هەڵە لە سڕینەوەی وێنە', 'error');
      }

      setFormData(prev => ({ ...prev, receipt: '' }));
      setShowExpenseInputs(false);
      setSelectedCategory('');
      setPaymentType('واسڵ کراوە'); // Reset to default
      showAlert('فۆرم هەڵوەشایەوە', 'info');
    }
  };

  // Delete expense from API
  const deleteExpense = async (id) => {
    const expense = expenses.find(exp => exp.id === id);
    
    const confirmationModal = document.createElement('div');
    confirmationModal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4';
    confirmationModal.innerHTML = `
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full transform animate-scale-in">
        <div class="p-6 text-center">
          <div class="w-16 h-16 mx-auto mb-4 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
            <span class="text-2xl">⚠️</span>
          </div>
          
          <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">
            دڵنیای لە سڕینەوە؟
          </h3>
          
          <p class="text-gray-600 dark:text-gray-300 mb-2">
            دڵنیای لە سڕینەوەی ئەم مەسرەفە؟
          </p>
          
          ${expense ? `
            <div class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 mb-4">
              <p class="text-sm font-medium text-red-800 dark:text-red-200">
                ${expense.category} - ${expense.amount} د.
              </p>
              <p class="text-xs text-red-600 dark:text-red-400 mt-1">
                ${expense.description || 'بێ وەسف'}
              </p>
            </div>
          ` : ''}
          
          <p class="text-sm text-red-600 dark:text-red-400 font-medium">
            ⚠️ ئەم کردارە ناگەڕێتەوە!
          </p>
        </div>
        
        <div class="flex border-t border-gray-200 dark:border-gray-700">
          <button 
            class="flex-1 py-4 px-6 text-gray-600 dark:text-gray-400 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 rounded-bl-2xl transition-colors duration-200"
            onclick="this.closest('.fixed').remove()"
          >
            پاشگەزبوونەوە
          </button>
          <button 
            class="flex-1 py-4 px-6 text-red-600 dark:text-red-400 font-medium hover:bg-red-50 dark:hover:bg-red-900/20 border-r border-gray-200 dark:border-gray-700 rounded-br-2xl transition-colors duration-200"
            id="confirmDelete"
          >
            بەڵێ، بسڕەوە
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(confirmationModal);

    return new Promise((resolve) => {
      const confirmBtn = confirmationModal.querySelector('#confirmDelete');
      const cancelBtn = confirmationModal.querySelector('button:first-of-type');

      const cleanup = () => {
        confirmationModal.remove();
        confirmBtn.removeEventListener('click', confirmHandler);
        cancelBtn.removeEventListener('click', cancelHandler);
      };

      const confirmHandler = () => {
        cleanup();
        resolve(true);
      };

      const cancelHandler = () => {
        cleanup();
        resolve(false);
      };

      confirmBtn.addEventListener('click', confirmHandler);
      cancelBtn.addEventListener('click', cancelHandler);
      
      confirmationModal.addEventListener('click', (e) => {
        if (e.target === confirmationModal) {
          cancelHandler();
        }
      });
    }).then(async (confirmed) => {
      if (!confirmed) return;

      try {
        await axios.delete(`http://127.0.0.1:8000/api/expenseslm/${id}`);
        
        // Refresh expenses with current pagination and filters
        const filters = {};
        if (filterDate) filters.date = filterDate;
        if (filterCategory) filters.category = filterCategory;
        if (filterPaymentType) filters.payment_type = filterPaymentType;
        
        fetchExpenses(expensesPagination.currentPage, filters);
        
        showAlert('مەسرەف بە سەرکەوتوویی سڕایەوە', 'success');
      } catch (error) {
        console.error('Error deleting expense:', error);
        showAlert('هەڵە لە سڕینەوەی مەسرەف', 'error');
      }
    });
  };

  const refreshSalaryEmployee = async () => {
    const month = new Date().getMonth() + 1
    const year = new Date().getFullYear();

    const showConfirmationDialog = () => {
      return new Promise((resolve) => {
        const dialog = document.createElement('div');
        dialog.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4';
        dialog.innerHTML = `
          <div class="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-sm w-full border border-gray-200 dark:border-gray-700">
            <div class="p-6 text-center">
              <div class="w-16 h-16 bg-yellow-100 dark:bg-yellow-900 rounded-full flex items-center justify-center mx-auto mb-4">
                <span class="text-2xl">💰</span>
              </div>
              <h3 class="text-lg font-bold text-gray-900 dark:text-white mb-2">نوێکردنەوەی مووچە</h3>
              <p class="text-gray-600 dark:text-gray-400 text-sm">
                دڵنیای لە نوێکردنەوەی لیستی مووچەی مانگی
                <br>
                <strong class="text-yellow-600 dark:text-yellow-400">${month} ساڵی ${year}</strong>؟
              </p>
            </div>

            <div class="flex gap-3 p-4 border-t dark:border-gray-700">
              <button 
                id="confirmCancel"
                class="flex-1 px-4 py-2.5 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors font-medium"
              >
                نەخێر
              </button>
              <button 
                id="confirmRefresh"
                class="flex-1 px-4 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-colors font-medium flex items-center justify-center gap-2"
              >
                <span>بەڵێ</span>
                <span>🔄</span>
              </button>
            </div>
          </div>
        `;

        document.body.appendChild(dialog);

        const cleanup = () => document.body.removeChild(dialog);
        
        dialog.querySelector('#confirmRefresh').onclick = () => { cleanup(); resolve(true); };
        dialog.querySelector('#confirmCancel').onclick = () => { cleanup(); resolve(false); };
        dialog.onclick = (e) => { if (e.target === dialog) { cleanup(); resolve(false); } };
      });
    };

    try {
      const confirmed = await showConfirmationDialog();
      if (!confirmed) return;

      const response = await axios.put('http://127.0.0.1:8000/api/salary_statisticslm');
      console.log(response.data);
      
      showAlert(`لیستی مووچەی ${month} ${year} بەسەرکەوتووی نوێکرا ✅`, 'success');
      fetchEmployees();
      
    } catch (error) {
      console.error('Error refreshing salary list:', error);
      showAlert('هەڵە لە نوێکردنەوەی لیستی مووچە ⚠️', 'error');
    }
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString('ar-IQ');
    } catch (error) {
      return dateString;
    }
  };

  const removeReceipt = async () => {
    try {
      await axios.delete(`http://127.0.0.1:8000/api/delete-imagelm`, {
        data: { filename: formData.receipt }
      });

      setFormData(prev => ({
        ...prev,
        receipt: ''
      }));

      showAlert('وێنە سڕایەوە', 'info');
      console.log("Deleted image:", formData.receipt);
    } catch (error) {
      console.error('Error deleting image:', error);
      showAlert('هەڵە لە سڕینەوەی وێنە', 'error');
    }
  };

  // Alert types configuration
  const alertConfig = {
    success: {
      bgColor: 'bg-green-500',
      borderColor: 'border-green-400',
      textColor: 'text-white',
      icon: '✅',
      title: 'سەرکەوتوو'
    },
    error: {
      bgColor: 'bg-red-500',
      borderColor: 'border-red-400',
      textColor: 'text-white',
      icon: '❌',
      title: 'هەڵە'
    },
    warning: {
      bgColor: 'bg-yellow-500',
      borderColor: 'border-yellow-400',
      textColor: 'text-white',
      icon: '⚠️',
      title: 'ئاگاداری'
    },
    info: {
      bgColor: 'bg-blue-500',
      borderColor: 'border-blue-400',
      textColor: 'text-white',
      icon: 'ℹ️',
      title: 'زانیاری'
    }
  };

  // Pagination Component
  const Pagination = ({ pagination, onPageChange, onPerPageChange, type = 'expenses' }) => {
    const { currentPage, totalPages, totalItems, perPage } = pagination;
    
    const renderPageNumbers = () => {
      const pages = [];
      const maxVisiblePages = 5;
      
      let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
      let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
      
      if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
      }
      
      for (let i = startPage; i <= endPage; i++) {
        pages.push(
          <button
            key={i}
            onClick={() => onPageChange(i)}
            className={`px-3 py-1 mx-1 rounded-lg transition-all duration-300 ${
              currentPage === i
                ? 'bg-blue-500 text-white shadow-lg'
                : darkMode
                  ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {i}
          </button>
        );
      }
      
      return pages;
    };

    return (
      <div className="flex flex-col sm:flex-row items-center justify-between mt-6 p-4 border-t dark:border-gray-700 space-y-4 sm:space-y-0">
        {/* Items per page selector */}
        <div className="flex items-center space-x-3 space-x-reverse">
          <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            پیشاندان:
          </span>
          <select
            value={perPage}
            onChange={(e) => onPerPageChange(Number(e.target.value))}
            className={`px-3 py-1 rounded-lg border text-sm ${
              darkMode 
                ? 'bg-gray-700 border-gray-600 text-white' 
                : 'bg-white border-gray-300 text-gray-700'
            }`}
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
          <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            لە {totalItems} تۆمار
          </span>
        </div>

        {/* Page navigation */}
        <div className="flex items-center space-x-2 space-x-reverse">
          {/* First page */}
          <button
            onClick={() => onPageChange(1)}
            disabled={currentPage === 1}
            className={`p-2 rounded-lg transition-all duration-300 ${
              currentPage === 1
                ? 'opacity-50 cursor-not-allowed'
                : darkMode
                  ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            ⏮️
          </button>

          {/* Previous page */}
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className={`p-2 rounded-lg transition-all duration-300 ${
              currentPage === 1
                ? 'opacity-50 cursor-not-allowed'
                : darkMode
                  ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            ◀️
          </button>

          {/* Page numbers */}
          {renderPageNumbers()}

          {/* Next page */}
          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className={`p-2 rounded-lg transition-all duration-300 ${
              currentPage === totalPages
                ? 'opacity-50 cursor-not-allowed'
                : darkMode
                  ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            ▶️
          </button>

          {/* Last page */}
          <button
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage === totalPages}
            className={`p-2 rounded-lg transition-all duration-300 ${
              currentPage === totalPages
                ? 'opacity-50 cursor-not-allowed'
                : darkMode
                  ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            ⏭️
          </button>
        </div>

        {/* Page info */}
        <div className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
          پەڕە {currentPage} لە {totalPages}
        </div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen ${darkMode ? 'bg-gray-900' : 'bg-gray-50'} pt-[6em] lg:mr-[15em] transition-colors duration-300`}>
      
      {/* Modern Toast Notification System */}
      {alert.show && (
        <div className="fixed top-20 right-4 z-50 animate-fade-in-down">
          <div className={`
            relative rounded-2xl shadow-2xl border-2 max-w-sm transform transition-all duration-500
            ${alertConfig[alert.type].bgColor}
            ${alertConfig[alert.type].borderColor}
            ${alertConfig[alert.type].textColor}
            backdrop-blur-sm bg-opacity-95
            hover:scale-105 transition-transform duration-300
          `}>
            <div className="absolute top-0 left-0 right-0 h-1 bg-white bg-opacity-30 rounded-t-2xl">
              <div 
                className="h-full bg-white bg-opacity-50 rounded-t-2xl transition-all duration-4000 ease-linear"
                style={{ width: '100%' }}
              />
            </div>
            
            <div className="p-4">
              <div className="flex items-start space-x-3 space-x-reverse">
                <div className="flex-shrink-0 text-2xl animate-bounce">
                  {alertConfig[alert.type].icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">
                      {alertConfig[alert.type].title}
                    </p>
                    <button 
                      onClick={() => setAlert(prev => ({ ...prev, show: false }))}
                      className="flex-shrink-0 ml-3 text-white hover:text-gray-200 transition-colors duration-200 hover:scale-110"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-sm mt-1 leading-relaxed">
                    {alert.message}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="absolute top-2 right-2 opacity-20">
              <div className="w-8 h-8 rounded-full bg-white"></div>
            </div>
            <div className="absolute bottom-2 left-2 opacity-20">
              <div className="w-6 h-6 rounded-full bg-white"></div>
            </div>
          </div>
        </div>
      )}

      {/* Image View Modal */}
      {viewingImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex flex-col items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-4xl w-full shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">وێنەی پەڕەی مەسرەف</h3>
              <button
                onClick={() => setViewingImage(null)}
                className="p-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors duration-200"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex justify-center bg-gray-100 rounded-lg p-4">
              <img 
                src={viewingImage} 
                alt="وێنەی پەڕەی مەسرەف" 
                className="max-w-full max-h-96 object-contain rounded-lg shadow-lg"
              />
            </div>
            <div className="flex justify-center mt-6">
              <button
                onClick={() => setViewingImage(null)}
                className="px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all duration-300 transform hover:scale-105"
              >
                داخستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Camera Modal */}
      {showCamera && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex flex-col items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-bold text-center mb-4 text-gray-800">وێنەی پەڕەی مەسرەف بگرە</h3>
            
            {cameraError ? (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
                <div className="text-red-500 text-lg mb-2">❌</div>
                <p className="text-red-700 font-medium">{cameraError}</p>
              </div>
            ) : (
              <>
                <div className="relative bg-black rounded-xl overflow-hidden mb-6 border-4 border-gray-300 shadow-inner">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-64 object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                  
                  <div className="absolute inset-0 border-2 border-white border-dashed rounded-xl m-2 pointer-events-none"></div>
                </div>
                
                <div className="flex justify-center space-x-4 space-x-reverse">
                  <button
                    onClick={() => setShowCamera(false)}
                    className="px-6 py-3 mx-3 bg-gray-500 text-white rounded-xl font-semibold hover:bg-gray-600 transition-all duration-300 transform hover:scale-105"
                  >
                    پاشگەزبوونەوە
                  </button>
                  <button
                    onClick={capturePhoto}
                    className="px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold flex items-center space-x-2 space-x-reverse hover:bg-blue-700 transition-all duration-300 transform hover:scale-105"
                  >
                    <span className="text-xl">📸</span>
                    <span>وێنە بگرە</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4">
        
        {/* Expense Form - Always Visible */}
        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl shadow-2xl border ${darkMode ? 'border-gray-700' : 'border-gray-200'} mb-6 md:mb-8`}>
          
          {/* Expense Form */}
          <form onSubmit={handleSubmit} className="py-6 px-3 sm:px-4 md:px-6">
            <h2 className={`text-xl md:text-2xl font-bold mb-6 ${darkMode ? 'text-white' : 'text-gray-800'} text-center`}>
              {editingExpense ? 'دەستکاری کردنی مەسرەف' : 'زیادکردنی مەسرەف'}
            </h2>

            {/* Categories as Buttons */}
            <div className="mb-6">
              <label className={`block text-md font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-4 text-center`}>
                جۆری مەسرەف هەڵبژێرە
                <span className="text-red-500 mr-2">*</span>
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4 md:gap-3">
                {categories.map(category => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => handleCategorySelect(category.name)}
                    className={`px-3 py-4 sm:px-4 sm:py-3 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-md flex flex-col items-center justify-center min-h-[85px] ${
                      selectedCategory === category.name
                        ? 'bg-gradient-to-br from-blue-600 to-purple-600 text-white ring-4 ring-blue-500/30'
                        : darkMode
                          ? 'bg-white/10 backdrop-blur-sm border border-gray-300/20 text-gray-200 hover:bg-white/20'
                          : 'bg-gray-100 border border-gray-300 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <span className="text-2xl mb-2">{category.icon}</span>
                    <span className="text-xs font-medium text-center leading-tight px-1">{category.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Expense Inputs - Show only when category is selected */}
            {showExpenseInputs && (
              <div className="space-y-6 border-t dark:border-gray-700 pt-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left Column */}
                  <div className="space-y-4">
                    {/* Selected Category Display */}
                    <div className={`p-4 rounded-xl ${darkMode ? 'bg-gradient-to-br from-blue-600 to-purple-600' : 'bg-gradient-to-br from-blue-500 to-purple-500'} text-white text-center`}>
                      <div className="flex items-center justify-center space-x-3 space-x-reverse">
                        <span className="text-2xl">
                          {categories.find(cat => cat.name === selectedCategory)?.icon}
                        </span>
                        <span className="text-lg font-bold">
                          {selectedCategory}
                        </span>
                      </div>
                    </div>

                    {/* Company Name Search Input */}
                    <div className="group relative">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors`}>
                        ناوی کۆمپانیا
                        <span className="text-red-500 mr-2">*</span>
                      </label>
                      
                      <div className="relative">
                        <input
                          type="text"
                          value={companySearch}
                          onChange={handleCompanySearchChange}
                          onFocus={() => setShowSuggestions(true)}
                          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                          className={`w-full p-3 text-sm rounded-xl border-2 ${
                            darkMode 
                              ? 'border-gray-600 bg-gray-700 text-white' 
                              : 'border-gray-300 bg-white text-gray-900'
                          } focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300 pr-10`}
                          placeholder="ناوی کۆمپانیا بنووسە یان لە لیستەکە هەڵیبژێرە"
                          required
                        />
                        
                        <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                          <span className={`text-lg ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>🔍</span>
                        </div>
                      </div>

                      {/* Suggestions Dropdown */}
                      {showSuggestions && (companySearch.trim() !== '' || companySuggestions.length > 0) && (
                        <div className={`absolute z-10 w-full mt-1 rounded-xl shadow-2xl border-2 ${
                          darkMode 
                            ? 'bg-gray-800 border-gray-600' 
                            : 'bg-white border-gray-200'
                        } max-h-60 overflow-y-auto`}>
                          {/* Add New Company Option */}
                          {companySearch.trim() !== '' && !existingCompanies.includes(companySearch.trim()) && (
                            <button
                              type="button"
                              onClick={handleAddNewCompany}
                              className={`w-full text-right p-3 border-b ${
                                darkMode 
                                  ? 'border-gray-700 hover:bg-gray-700 text-green-400' 
                                  : 'border-gray-200 hover:bg-gray-100 text-green-600'
                              } transition-colors duration-200 flex items-center justify-between`}
                            >
                              <span>زیادکردنی کۆمپانیای نوێ:</span>
                              <span className="font-bold">{companySearch}</span>
                              <span className="text-lg ml-2">➕</span>
                            </button>
                          )}

                          {/* Existing Companies List */}
                          {companySuggestions.map((company, index) => (
                            <button
                              key={index}
                              type="button"
                              onClick={() => handleCompanySelect(company)}
                              className={`w-full text-right p-3 ${
                                index < companySuggestions.length - 1 
                                  ? darkMode ? 'border-b border-gray-700' : 'border-b border-gray-200'
                                  : ''
                              } ${
                                darkMode 
                                  ? 'hover:bg-gray-700 text-gray-200' 
                                  : 'hover:bg-gray-100 text-gray-700'
                              } transition-colors duration-200 flex items-center justify-between`}
                            >
                              <span>{company}</span>
                              <span className="text-lg ml-2">🏢</span>
                            </button>
                          ))}

                          {/* Empty State */}
                          {companySuggestions.length === 0 && companySearch.trim() === '' && (
                            <div className={`p-4 text-center ${
                              darkMode ? 'text-gray-400' : 'text-gray-500'
                            }`}>
                              هیچ کۆمپانیایەک نیە
                            </div>
                          )}
                        </div>
                      )}

                      {/* Recent Companies Hint */}
                      {!showSuggestions && existingCompanies.length > 0 && (
                        <div className={`mt-2 text-xs ${
                          darkMode ? 'text-gray-400' : 'text-gray-500'
                        }`}>
                          کۆمپانیا پێشووەکان: {existingCompanies.slice(0, 3).join('، ')}
                          {existingCompanies.length > 3 && ' ...'}
                        </div>
                      )}
                    </div>

                    {/* Quantity Input */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors`}>
                        بڕ
                      </label>
                      <input
                        type="text"
                        name="quantity"
                        value={formData.quantity}
                        onChange={handleInputChange}
                        className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300`}
                        placeholder="بڕ بنووسە یان ژمارە داخڵ بکە"
                        required
                      />
                    </div>

                    {/* Unit Input */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors`}>
                        یەکەی پێوانە
                      </label>
                      <div className="space-y-2">
                        <input
                          type="text"
                          name="unit"
                          value={formData.unit}
                          onChange={handleInputChange}
                          className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300`}
                          placeholder="یەکەی پێوانە بنووسە یان لە خوارەوە هەڵبژێرە"
                        />
                        
                        <div className="flex flex-wrap gap-2">
                          {measurementUnits.map(unit => (
                            <button
                              key={unit.id}
                              type="button"
                              onClick={() => setFormData(prev => ({
                                ...prev,
                                unit: unit.symbol
                              }))}
                              className={`px-3 py-2 text-xs rounded-lg transition-all duration-200 ${
                                formData.unit === unit.symbol
                                  ? 'bg-blue-500 text-white'
                                  : darkMode
                                    ? 'bg-gray-600 text-gray-200 hover:bg-gray-500'
                                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                              }`}
                            >
                              {unit.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Amount Input */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors`}>
                        بڕی مەسرەف (دینار)
                        <span className="text-red-500 mr-2">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          name="amount"
                          value={formData.amount ? new Intl.NumberFormat().format(formData.amount) : ''}
                          onChange={(e) => {
                            const value = e.target.value.replace(/[^0-9]/g, '');
                            setFormData(prev => ({
                              ...prev,
                              amount: value
                            }));
                          }}
                          className={`w-full p-3 text-sm rounded-xl border-2 ${
                            darkMode
                              ? 'border-gray-600 bg-gray-700 text-white'
                              : 'border-gray-300 bg-white text-gray-900'
                          } focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300 pr-12`}
                          placeholder="بڕی مەسرەف بنووسە"
                          inputMode="numeric"
                          required
                        />
                        <span
                          className={`absolute left-3 top-1/2 transform -translate-y-1/2 text-sm font-bold ${
                            darkMode ? 'text-gray-400' : 'text-gray-500'
                          }`}
                        >
                          د.
                        </span>
                      </div>
                    </div>

                    {/* Payment Type Selection - Updated labels */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors`}>
                        جۆری واسڵ
                      </label>
                      <div className="flex gap-4">
                        <button
                          type="button"
                          onClick={() => setPaymentType('واسڵ کراوە')}
                          className={`flex-1 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 ${
                            paymentType === 'واسڵ کراوە'
                              ? 'bg-green-500 text-white ring-4 ring-green-500/30'
                              : darkMode
                                ? 'bg-gray-600 text-gray-200 hover:bg-gray-500'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          }`}
                        >
                          واسڵ کراوە
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentType('واسڵ نەکراوە')}
                          className={`flex-1 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 ${
                            paymentType === 'واسڵ نەکراوە'
                              ? 'bg-red-500 text-white ring-4 ring-red-500/30'
                              : darkMode
                                ? 'bg-gray-600 text-gray-200 hover:bg-gray-500'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          }`}
                        >
                          واسڵ نەکراوە
                        </button>
                      </div>
                    </div>

                    {/* Date */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors`}>
                        بەروار
                        <span className="text-red-500 mr-2">*</span>
                      </label>
                      <input
                        type="date"
                        name="date"
                        value={formData.date}
                        onChange={handleInputChange}
                        required
                        className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300 cursor-pointer`}
                      />
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="space-y-4">
                    {/* Description */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors`}>
                        وەسف
                        <span className="text-red-500 mr-2">*</span>
                      </label>
                      <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        rows="6"
                        className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300 resize-none`}
                        placeholder="وەسفی مەسرەف بنووسە..."
                      />
                    </div>

                    {/* Receipt Section */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors`}>
                        پەڕەی مەسرەف
                      </label>
                      
                      {formData.receipt ? (
                        <div className={`border-2 rounded-xl p-4 ${darkMode ? 'border-green-600 bg-green-900/20' : 'border-green-500 bg-green-50'}`}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3 space-x-reverse">
                              <span className="text-2xl">📷</span>
                              <div>
                                <p className={`text-sm font-medium ${darkMode ? 'text-green-300' : 'text-green-700'}`}>
                                  وێنە گیراوە
                                </p>
                                <p className={`text-xs ${darkMode ? 'text-green-400' : 'text-green-600'}`}>
                                  {formData.receipt}
                                </p>
                              </div>
                            </div>
                            <div className="flex space-x-2 space-x-reverse">
                              <button
                                type="button"
                                onClick={() => handleViewImage(formData.receipt)}
                                className={`p-2 rounded-lg transition-all duration-300 transform hover:scale-110 ${
                                  darkMode ? 'hover:bg-green-800' : 'hover:bg-green-200'
                                }`}
                                title="بینینی وێنە"
                              >
                                👁️
                              </button>
                              <button
                                type="button"
                                onClick={removeReceipt}
                                className={`p-2 rounded-lg transition-all duration-300 transform hover:scale-110 ${
                                  darkMode ? 'hover:bg-green-800' : 'hover:bg-green-200'
                                }`}
                                title="سڕینەوەی وێنە"
                              >
                                🗑️
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div 
                          onClick={() => setShowCamera(true)}
                          className={`border-2 border-dashed rounded-xl p-6 text-center transition-all duration-300 group-hover:border-blue-500 cursor-pointer transform hover:scale-105 ${
                            darkMode 
                              ? 'border-gray-600 group-hover:bg-blue-900/20' 
                              : 'border-gray-300 group-hover:bg-blue-50'
                          }`}
                        >
                          <div className="text-3xl mb-3">📷</div>
                          <div>
                            <p className={`text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-600'} mb-1`}>
                              کلیک بکە بۆ گرتنی وێنە
                            </p>
                            <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                              کامێرای دواوە
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row justify-center space-y-3 sm:space-y-0 sm:space-x-4 space-x-reverse mt-6 pt-6 border-t dark:border-gray-700">
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={loading}
                    className={`px-8 py-3 mx-3 rounded-full font-semibold text-sm transition-all duration-300 transform hover:scale-105 shadow-lg ${
                      darkMode 
                        ? 'bg-white/10 backdrop-blur-sm border border-gray-300/20 text-gray-200 hover:bg-white/20' 
                        : 'bg-gray-100 border border-gray-300 text-gray-700 hover:bg-gray-200'
                    } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    پاشگەزبوونەوە
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className={`px-8 py-3 rounded-full font-semibold text-sm text-white bg-gradient-to-br from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 transition-all duration-300 transform hover:scale-105 shadow-lg ${
                      loading ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    {loading ? 'لە پەروەردەکردنە...' : (editingExpense ? 'نوێکردنەوەی مەسرەف' : 'زیادکردنی مەسرەف')}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Tables Section with Beautiful Tabs */}
        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl shadow-2xl border ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          
          {/* Beautiful Tabs Header */}
          <div className="p-4 sm:p-6 border-b dark:border-gray-700">
            <div className="flex flex-col sm:flex-row justify-center space-y-3 sm:space-y-0 sm:space-x-8 space-x-reverse">
              <button
                onClick={() => setActiveTab('expenses')}
                className={`flex items-center mx-5 justify-center space-x-6 space-x-reverse px-6 py-4 sm:px-8 sm:py-4 rounded-2xl font-bold text-sm sm:text-md transition-all duration-500 transform hover:scale-105 active:scale-95 ${
                  activeTab === 'expenses'
                    ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-2xl ring-4 ring-blue-500/30'
                    : darkMode 
                      ? 'bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-white shadow-lg' 
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-800 shadow-lg'
                }`}
              >
                <span className="text-xl">💰</span>
                <span>مەسرەف</span>
              </button>

              <button
                onClick={() => setActiveTab('employees')}
                className={`flex items-center mx-5 justify-center space-x-6 space-x-reverse px-6 py-4 sm:px-8 sm:py-4 rounded-2xl font-bold text-sm sm:text-md transition-all duration-500 transform hover:scale-105 active:scale-95 ${
                  activeTab === 'employees'
                    ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-2xl ring-4 ring-green-500/30'
                    : darkMode 
                      ? 'bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-white shadow-lg' 
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-800 shadow-lg'
                }`}
              >
                <span className="text-xl ">👥</span>
                <span>کارمەند</span>
              </button>
            </div>
          </div>

          {/* Tables Content */}
          <div className="pt-6">
            {activeTab === 'expenses' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row px-4 sm:px-6 items-center justify-between mb-6 gap-4">
                  <h3 className={`text-lg sm:text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-800'} flex items-center space-x-3 space-x-reverse`}>
                    <span>📊</span>
                    <span>لیستی مەسرەفەکان</span>
                  </h3>
                  <div className={`px-4 py-2 rounded-xl ${darkMode ? 'bg-blue-900/50 text-blue-300' : 'bg-blue-100 text-blue-700'} font-medium`}>
                    {expensesPagination.totalItems} مەسرەف
                  </div>
                </div>

                {/* Filter Section */}
                <div className={`rounded-xl mx-4`}>
                  <div className="flex flex-col sm:flex-row items-center sm:items-center justify-between mb-4 gap-2">
                    <button
                      onClick={resetExpenseFilters}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
                        darkMode 
                          ? 'bg-gray-600 text-gray-200 hover:bg-gray-500' 
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      پاکردنەوەی فلتەر
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {/* Date Filter */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2`}>
                        بەروار
                      </label>
                      <input
                        type="date"
                        value={filterDate}
                        onChange={(e) => setFilterDate(e.target.value)}
                        className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-800 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300`}
                      />
                    </div>

                    {/* Category Filter */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2`}>
                        جۆر
                      </label>
                      <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-800 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300`}
                      >
                        <option value="">هەموو جۆرەکان</option>
                        {categories.map(category => (
                          <option key={category.id} value={category.name}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Payment Type Filter - New Filter */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2`}>
                        جۆری واسڵ
                      </label>
                      <select
                        value={filterPaymentType}
                        onChange={(e) => setFilterPaymentType(e.target.value)}
                        className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-800 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300`}
                      >
                        <option value="">هەموو جۆرەکان</option>
                        <option value="واسڵ کراوە">واسڵ کراوە</option>
                        <option value="واسڵ نەکراوە">واسڵ نەکراوە</option>
                      </select>
                    </div>
                  </div>
                </div>
                
                {loading ? (
                  <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto  max-h-[600px] overflow-y-auto    dark:border-gray-700 mb-6 ">
                      <table className="w-full md:w-full">
                        <thead className="sticky top-0 z-10">
                          <tr className={`${darkMode ? 'bg-gray-700' : 'bg-gray-50'} ${darkMode ? 'text-gray-100' : 'text-gray-900'} border-b dark:border-gray-600`}>
                            <th className="p-2 md:p-4 text-right text-sm md:text-sm font-bold">جۆر</th>
                            <th className="px-10 md:px-10 text-right text-sm md:text-sm font-bold">کۆمپانیا</th>
                            <th className="p-2 md:p-4 text-right text-sm md:text-sm font-bold">جۆری واسڵ</th>
                            <th className="px-10 py-6 md:px-10 text-right text-sm md:text-sm font-bold">بڕ</th>
                            <th className="p-2 md:p-4 text-right text-sm md:text-sm font-bold hidden sm:table-cell">یەکە</th>
                            <th className="p-2 md:p-4 text-right text-sm md:text-sm font-bold">نرخ</th>
                            <th className="p-2 md:p-4 text-right text-sm md:text-sm font-bold hidden lg:table-cell">بەروار</th>
                            <th className="pr-20 md:px-20 text-right text-sm md:text-sm font-bold">کردارەکان</th>
                          </tr>
                        </thead>
                        <tbody className='overflow-y-auto  max-h-[5em]    dark:border-gray-700 mb-6'>
                          {safeExpenses.map(expense => (
                            <tr key={expense.id} className={`border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-300 overflow-y-auto`}>
                              {/* Category Column */}
                              <td className="p-2 md:p-4">
                                <div className="min-w-[120px]">
                                  <p className={`text-sm font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                    {expense.category}
                                  </p>
                                  
                                  <p className={`text-xs sm:hidden mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                    {formatDate(expense.date)}
                                  </p>

                                  <p className={`text-xs mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'} line-clamp-2`}>
                                    {expense.description}
                                  </p>
                                </div>
                              </td>

                              {/* Company Name Column */}
                              <td className="px-10 md:px-10">
                                <span className={`text-sm font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                  {expense.companyName || '-'}
                                </span>
                              </td>

                              {/* Payment Type Column - Updated styling */}
                              <td className="p-2 md:p-4">
                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-bold ${
                                  expense.payment_type === 'واسڵ کراوە'
                                    ? darkMode ? 'bg-green-900 text-green-200' : 'bg-green-100 text-green-800'
                                    : darkMode ? 'bg-red-900 text-red-200' : 'bg-red-100 text-red-800'
                                }`}>
                                  {expense.payment_type === 'واسڵ کراوە' ? 'واسڵ کراوە' : 
                                   expense.payment_type === 'واسڵ نەکراوە' ? 'واسڵ نەکراوە' : 
                                   expense.payment_type || 'واسڵ کراوە'}
                                </span>
                              </td>

                              {/* Quantity Column */}
                              <td className="px-10 md:px-10">
                                <div className="flex flex-col">
                                  <span className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                    {expense.quantity || '-'}
                                  </span>
                                  
                                  <span className={`text-xs sm:hidden mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                    {expense.unit || '-'}
                                  </span>
                                </div>
                              </td>

                              {/* Unit Column - Hidden on mobile */}
                              <td className="p-2 md:p-4 hidden sm:table-cell">
                                <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                  {expense.unit || '-'}
                                </span>
                              </td>

                              {/* Amount Column */}
                              <td className="md:p-4">
                                <span
                                  className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}
                                >
                                  {expense.amount
                                    ? new Intl.NumberFormat('en-US').format(Number(expense.amount))
                                    : 0}{' '}
                                  د.
                                </span>
                              </td>

                              {/* Date Column - Hidden on mobile and medium screens */}
                              <td className="p-2 md:p-4 hidden lg:table-cell">
                                <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                  {formatDate(expense.date)}
                                </span>
                              </td>

                              {/* Actions Column */}
                              <td className=" pt-3 pb-3 pl-3 md:p-4">
                                <div className="flex flex-wrap gap-4 md:gap-4 justify-end">
                                  {/* Edit Button */}
                                  <button
                                    onClick={() => handleEdit(expense)}
                                    className={`p-2 md:p-2 rounded-lg transition-all duration-300 transform hover:scale-110 active:scale-95 ${
                                      darkMode 
                                        ? 'bg-blue-900/50 text-blue-300 hover:bg-blue-800' 
                                        : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                                    }`}
                                    title="دەستکاری"
                                  >
                                    <span className="text-base md:text-base">✏️</span>
                                  </button>
                                  
                                  {/* View Image Button */}
                                  {expense.receipt && (
                                    <button
                                      onClick={() => handleViewImage(expense.receipt)}
                                      className={`p-2 md:p-2 rounded-lg transition-all duration-300 transform hover:scale-110 active:scale-95 ${
                                        darkMode 
                                          ? 'bg-green-900/50 text-green-300 hover:bg-green-800' 
                                          : 'bg-green-100 text-green-600 hover:bg-green-200'
                                      }`}
                                      title="بینینی وێنە"
                                    >
                                      <span className="text-md md:text-base">📸</span>
                                    </button>
                                  )}
                                  
                                  {/* Delete Button */}
                                  <button
                                    onClick={() => deleteExpense(expense.id)}
                                    className={`p-2 md:p-2 rounded-lg transition-all duration-300 transform hover:scale-110 active:scale-95 ${
                                      darkMode 
                                        ? 'bg-red-900/50 text-red-300 hover:bg-red-800' 
                                        : 'bg-red-100 text-red-600 hover:bg-red-200'
                                    }`}
                                    title="سڕینەوە"
                                  >
                                    <span className="text-base md:text-base">🗑️</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          
                          {/* Empty State */}
                          {safeExpenses.length === 0 && (
                            <tr>
                              <td colSpan="8" className="p-6 md:p-8 text-center">
                                <div className="flex flex-col items-center space-y-3">
                                  <span className="text-3xl md:text-4xl">📝</span>
                                  <p className={`text-sm md:text-md ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                    {expensesPagination.totalItems === 0 ? 'هیچ مەسرەفێک نیە' : 'هیچ مەسرەفێک بەم پاڵێوراوە نەدۆزرایەوە'}
                                  </p>
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination for Expenses */}
                    <Pagination
                      pagination={expensesPagination}
                      onPageChange={handleExpensesPageChange}
                      onPerPageChange={handleExpensesPerPageChange}
                      type="expenses"
                    />
                  </>
                )}
              </div>
            )}

            {activeTab === 'employees' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row px-4 sm:px-6 items-center justify-between mb-6 gap-4">
                  <h3 className={`text-lg sm:text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-800'} flex items-center space-x-3 space-x-reverse`}>
                    <span>👥</span>
                    <span>لیستی کارمەندان</span>
                  </h3>
                  <div className={`px-4 py-2 rounded-xl ${darkMode ? 'bg-green-900/50 text-green-300' : 'bg-green-100 text-green-700'} font-medium`}>
                    {employeesPagination.totalItems} کارمەند
                  </div>
                </div>

                {/* Employee Filter Section */}
                <div className={`py-4 rounded-xl mx-4`}>
                  <div className="flex flex-col sm:flex-row items-center sm:items-center justify-between mb-4 gap-4">
                    <button
                      onClick={resetEmployeeFilters}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
                        darkMode 
                          ? 'bg-gray-600 text-gray-200 hover:bg-gray-500' 
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      پاکردنەوەی فلتەر
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-2 gap-4">
                    {/* Employee Name Filter */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2`}>
                        ناو
                      </label>
                      <select
                        value={filterEmployeeName}
                        onChange={(e) => setFilterEmployeeName(e.target.value)}
                        className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-800 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-300`}
                      >
                        <option value="">هەموو کارمەندان</option>
                        {uniqueEmployeeNames.map((name, index) => (
                          <option key={index} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Salary Status Filter */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2`}>
                        دۆخی موچە
                      </label>
                      <select
                        value={filterSalaryStatus}
                        onChange={(e) => setFilterSalaryStatus(e.target.value)}
                        className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-800 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-300`}
                      >
                        <option value="">هەموو دۆخەکان</option>
                        <option value="received">موچەی وەرگرتوە</option>
                        <option value="not_received">موچەی وەرنەگرتوە</option>
                      </select>
                    </div>
                  </div>

                  {/* Selected Filter Info */}
                  {(filterEmployeeName || filterSalaryStatus) && (
                    <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                      <div className="flex items-center space-x-2 space-x-reverse text-sm text-green-800 dark:text-green-300">
                        <span>🔍</span>
                        <span>
                          پاڵێوراو: 
                          {filterEmployeeName && ` ناو: ${filterEmployeeName}`}
                          {filterEmployeeName && filterSalaryStatus && ' | '}
                          {filterSalaryStatus && (
                            filterSalaryStatus === 'received' ? ' موچەی وەرگرتوە' : ' موچەی وەرنەگرتوە'
                          )}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
                
                {loading ? (
                  <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto  dark:border-gray-700 mb-6">
                      <div className="mb-4">
                        <div className="pl-2 flex justify-between items-center mb-4">
                          <h1 className={` pr-2 text-lg md:text-xl font-bold ${darkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                            لیستی مووچەی مانگی {new Date().getMonth() + 1} ساڵی {new Date().getFullYear()}
                          </h1>

                          <button
                            onClick={refreshSalaryEmployee}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 ${
                              darkMode 
                                ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                                : 'bg-blue-500 hover:bg-blue-600 text-white'
                            } hover:shadow-lg transform hover:scale-105 active:scale-95`}
                            title="نوێکردنەوەی لیستەکە"
                          >
                            <span className="text-sm md:text-base">نوێکردنەوە</span>
                            <span className="text-lg">🔄</span>
                          </button>
                        </div>

                        <table className="w-full">
                          <thead>
                            <tr className={`${darkMode ? 'bg-gray-700' : 'bg-gray-50'} ${darkMode ? 'text-gray-200' : 'text-gray-700'} border-b dark:border-gray-600`}>
                              <th className="p-2 md:p-4 text-right text-base md:text-sm font-bold">ناو</th>
                              <th className="p-2 md:p-4 text-right text-base md:text-sm font-bold">پۆست</th>
                              <th className="p-2 md:p-4 text-right text-base md:text-sm font-bold hidden sm:table-cell">موچە</th>
                              <th className="p-2 md:p-4 text-right text-base md:text-sm font-bold">دۆخی موچە</th>
                              <th className="p-2 md:p-4 text-right text-base md:text-sm font-bold">کردارەکان</th>
                            </tr>
                          </thead>
                          <tbody>
                            {safeEmployees.map(employee => (
                              <tr key={employee.id} className={`border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-300`}>
                                {/* Name Column */}
                                <td className="p-2 md:p-4">
                                  <div className="min-w-[100px]">
                                    <p className={`text-sm font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                      {employee.name}
                                    </p>
                                    <p className={`text-xs font-bold sm:hidden mt-1 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                      {employee.salary?.toLocaleString()} د.
                                    </p>
                                  </div>
                                </td>

                                {/* Role Column */}
                                <td className="p-2 md:p-4">
                                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-bold ${
                                    darkMode ? 'bg-blue-900 text-blue-200' : 'bg-blue-100 text-blue-800'
                                  }`}>
                                    {employee.role}
                                  </span>
                                </td>

                                {/* Salary Column - Hidden on mobile */}
                                <td className="p-2 md:p-4 hidden sm:table-cell">
                                  <span className={`text-sm md:text-md font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                    {employee.salary?.toLocaleString()} د.
                                  </span>
                                </td>

                                {/* Salary Status Column */}
                                <td className="p-2 md:p-4">
                                  <div className="flex flex-col items-end md:items-start">
                                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs  ${
                                      employee.salary_received
                                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                                    }`}>
                                      {employee.salary_received ? 'موچەی وەرگرتوە' : 'موچەی وەرنەگرتوە'}
                                    </span>
                                  </div>
                                </td>

                                {/* Actions Column */}
                                <td className="p-2 md:p-4">
                                  <div className="flex flex-wrap gap-4 md:gap-4 justify-end">
                                    {/* Salary Received Button */}
                                    <button
                                      onClick={() => toggleSalaryReceived(employee.id, employee.salary_received)}
                                      disabled={loading}
                                      className={`p-1 md:p-2 rounded-lg transition-all duration-300 transform hover:scale-110 active:scale-95 ${
                                        employee.salary_received
                                          ? darkMode 
                                            ? 'bg-yellow-900/50 text-yellow-300 hover:bg-yellow-800' 
                                            : 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200'
                                          : darkMode 
                                            ? 'bg-green-900/50 text-green-300 hover:bg-green-800' 
                                            : 'bg-green-100 text-green-600 hover:bg-green-200'
                                      } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                                      title={employee.salary_received ? 'موچەی وەرنەگرتوە' : 'موچەی وەرگرتوە'}
                                    >
                                      <span className="text-lg md:text-lg ">{employee.salary_received ? '↶' : '💰'}</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                            
                            {/* Empty State */}
                            {safeEmployees.length === 0 && (
                              <tr>
                                <td colSpan="5" className="p-6 md:p-8 text-center">
                                  <div className="flex flex-col items-center space-y-3">
                                    <span className="text-3xl md:text-4xl">👨‍💼</span>
                                    <p className={`text-sm md:text-md ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                      {employeesPagination.totalItems === 0 ? 'هیچ کارمەندێک نیە' : 'هیچ کارمەندێک بەم پاڵێوراوە نەدۆزرایەوە'}
                                    </p>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Pagination for Employees */}
                    <Pagination
                      pagination={employeesPagination}
                      onPageChange={handleEmployeesPageChange}
                      onPerPageChange={handleEmployeesPerPageChange}
                      type="employees"
                    />
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExpenseFormLM;