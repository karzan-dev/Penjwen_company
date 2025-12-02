import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const SalesFormLM = () => {
  const [formData, setFormData] = useState({
    product_type: '',
    customer_name: '',
    quantity: '',
    unit: '2',
    price: '',
    total_amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    payment_type: 'واسڵ',
    wasl: null,
    gift: '0'
  });

  // Camera states
  const [showCamera, setShowCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [isCapturingPhoto, setIsCapturingPhoto] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Customer and driver information states
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');

  // New states for showing/hiding phone inputs
  const [showCustomerPhoneInput, setShowCustomerPhoneInput] = useState(false);
  const [showDriverPhoneInput, setShowDriverPhoneInput] = useState(false);

  const [sales, setSales] = useState([]);
  const [showSalesInputs, setShowSalesInputs] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ show: false, message: '', type: 'success' });
  const [editingSale, setEditingSale] = useState(null);
  
  // Filter states
  const [filterDate, setFilterDate] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterDriverOrCar, setFilterDriverOrCar] = useState('');
  const [filterPaymentType, setFilterPaymentType] = useState('');
  const [filteredSales, setFilteredSales] = useState([]);

  // Auto Load More states
  const [autoLoadPage, setAutoLoadPage] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [allSales, setAllSales] = useState([]);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Receipt state
  const [selectedSaleForReceipt, setSelectedSaleForReceipt] = useState(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showFormReceipt, setShowFormReceipt] = useState(false);

  // Auto-complete states
  const [customerSuggestions, setCustomerSuggestions] = useState([]);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const [existingCustomers, setExistingCustomers] = useState([]);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');

  // New auto-complete states for drivers and phones
  const [driverNameSuggestions, setDriverNameSuggestions] = useState([]);
  const [showDriverNameSuggestions, setShowDriverNameSuggestions] = useState(false);
  const [existingDriverNames, setExistingDriverNames] = useState([]);

  const [driverPhoneSuggestions, setDriverPhoneSuggestions] = useState([]);
  const [showDriverPhoneSuggestions, setShowDriverPhoneSuggestions] = useState(false);
  const [existingDriverPhones, setExistingDriverPhones] = useState([]);

  const [customerPhoneSuggestions, setCustomerPhoneSuggestions] = useState([]);
  const [showCustomerPhoneSuggestions, setShowCustomerPhoneSuggestions] = useState(false);
  const [existingCustomerPhones, setExistingCustomerPhones] = useState([]);

  const [isEditingPrice, setIsEditingPrice] = useState(false);
  const [editedPrice, setEditedPrice] = useState('');

  const [darkMode, setDarkMode] = useState(() => {
    const savedMode = localStorage.getItem("darkMode");
    return savedMode === "true";
  });

  const [block, setBlock] = useState(null);
  const [customerPhoneMap, setCustomerPhoneMap] = useState({});
  const [driverInfoMap, setDriverInfoMap] = useState({});
  const [carNumberMap, setCarNumberMap] = useState({});
  const [customerTypeMap, setCustomerTypeMap] = useState({});
  const apiUrl = 'http://127.0.0.1:8000/api/lm';

  // Car number states
  const [showCarNumberInput, setShowCarNumberInput] = useState(false);
  const [carNumber, setCarNumber] = useState('');
  const [showCarNumberSuggestions, setShowCarNumberSuggestions] = useState(false);
  const [carNumberSuggestions, setCarNumberSuggestions] = useState([]);
  const [previousCarNumbers, setPreviousCarNumbers] = useState([]);
  const [selectedCarSuggestionIndex, setSelectedCarSuggestionIndex] = useState(-1);

  // Customer receipt series state
  const [customerReceiptSeries, setCustomerReceiptSeries] = useState({});
  const [gift, setGift] = useState(0);

  // Server-side pagination states
  const [totalItems, setTotalItems] = useState(0);
  const [isLoadingSales, setIsLoadingSales] = useState(false);
  const [totalPages, setTotalPages] = useState(1);

  // Ref for scroll detection
  const tableContainerRef = useRef(null);
  const observerRef = useRef(null);

  // Image modal states
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedWasl, setSelectedWasl] = useState(null);

  // Safe array check for rendering
  const safeSales = Array.isArray(allSales) ? allSales : [];

  // Alert system
  const showAlert = (message, type = 'success', duration = 4000) => {
    setAlert({ show: true, message, type });
    setTimeout(() => {
      setAlert(prev => ({ ...prev, show: false }));
    }, duration);
  };

  // Camera Functions - FIXED
  const startCamera = async () => {
    try {
      setShowCamera(true);
      setIsCapturingPhoto(true);
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        } 
      });
      
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      showAlert('هەڵە لە کردنەوەی کامێرا', 'error');
      setShowCamera(false);
      setIsCapturingPhoto(false);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setShowCamera(false);
    setIsCapturingPhoto(false);
  };

  // 📸 Function to open modal
  const handleShowWaslImage = (waslPath) => {
    if (waslPath && waslPath !== 'receipts_manualm/default.png') {
      setSelectedWasl(`http://127.0.0.1:8000/${waslPath}`);
      setShowImageModal(true);
    } else {
      showAlert('وێنەی واسڵ بوونی نییە', 'warning');
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      // Draw current video frame to canvas
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Convert canvas to data URL
      const imageDataUrl = canvas.toDataURL('image/jpeg', 0.8);
      setCapturedImage(imageDataUrl);
      
      // Stop camera after capture
      stopCamera();
      
      showAlert('وێنەی واسڵ گیرا', 'success');
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    startCamera();
  };

  // FIXED: Convert base64 to File object
  const dataURLtoFile = (dataurl, filename) => {
    const arr = dataurl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    
    return new File([u8arr], filename, { type: mime });
  };

  
  const savePhoto = () => {
    if (capturedImage) {
      // Convert base64 to File object
      const file = dataURLtoFile(capturedImage, `wasl_${Date.now()}.jpg`);
      
      // Set the file to formData.wasl
      setFormData(prev => ({
        ...prev,
        wasl: file
      }));
      
      showAlert('وێنەی واسڵ پاشەکەوتکرا', 'success');
      setCapturedImage(null);
    }
  };
const removeWaslPhoto = async () => {
  try {
    if (editingSale?.id) {
      console.log("🧹 Resetting wasl for sale ID:", editingSale.id);

      // Send request to Laravel to delete the image and reset to default
      await axios.put(`http://127.0.0.1:8000/api/sales/waslm/${editingSale.id}`);
    }

    // Update frontend state
    setFormData(prev => ({
      ...prev,
      wasl: 'receipts_manualm/default.png'
    }));

    setCapturedImage(null);
    showAlert('🗑️ وێنەی واسڵ سڕایەوە و بۆ default گۆڕدرا', 'info');
  } catch (error) {
    console.error('❌ Error resetting wasl:', error);
    showAlert('❌ هەڵە لە سڕینەوەی وێنەی واسڵ', 'error');
  }
};


  const handleWasliDasti = () => {
    startCamera();
  };

  // فەنکشنێکی نوێ بۆ وەرگرتنی ژمارەی زنجیرە بۆ کڕیارێک
  const getReceiptSeries = (customerName) => {
    if (!customerName) return 1;
    return customerReceiptSeries[customerName] || 1;
  };

  // Calculate customer receipt series
  useEffect(() => {
    const calculateReceiptSeries = () => {
      const seriesMap = {};
      const customerSales = {};

      safeSales.forEach(sale => {
        if (sale.customer_name) {
          const customer = sale.customer_name;

          if (!customerSales[customer]) {
            customerSales[customer] = [];
          }

          customerSales[customer].push(sale);
        }
      });

      Object.keys(customerSales).forEach(customer => {
        const customerSalesList = customerSales[customer];
        seriesMap[customer] = customerSalesList.length;
      });

      setCustomerReceiptSeries(seriesMap);
    };

    if (safeSales.length > 0) {
      calculateReceiptSeries();
    }
  }, [safeSales]);

  // Enhanced Car Number Handlers
  const handleCarNumberChange = (e) => {
    const value = e.target.value.replace(/[^a-zA-Z0-9]/g, '');
    
    setCarNumber(value);
    setSelectedCarSuggestionIndex(-1);

    if (value.length > 0 && carNumberMap[value]) {
      const driverInfo = carNumberMap[value];
      setDriverName(driverInfo.driver_name || '');
      setDriverPhone(driverInfo.driver_phone || '');
      setShowDriverPhoneInput(true);
      showAlert('زانیاری شۆفێر خۆکارانە پڕکرایەوە', 'success', 2000);
    }

    if (value.length > 0) {
      const filtered = previousCarNumbers.filter(num =>
        num.toLowerCase().includes(value.toLowerCase())
      );
      setCarNumberSuggestions(filtered.slice(0, 5));
      setShowCarNumberSuggestions(true);
    } else {
      setShowCarNumberSuggestions(false);
      setCarNumberSuggestions([]);
    }
  };

  const handleCarNumberKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (showCarNumberSuggestions && carNumberSuggestions.length > 0) {
        setSelectedCarSuggestionIndex(prev => 
          prev < carNumberSuggestions.length - 1 ? prev + 1 : 0
        );
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (showCarNumberSuggestions && carNumberSuggestions.length > 0) {
        setSelectedCarSuggestionIndex(prev => 
          prev > 0 ? prev - 1 : carNumberSuggestions.length - 1
        );
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedCarSuggestionIndex >= 0 && carNumberSuggestions[selectedCarSuggestionIndex]) {
        handleCarNumberSelect(carNumberSuggestions[selectedCarSuggestionIndex]);
      } else if (carNumberSuggestions.length > 0) {
        handleCarNumberSelect(carNumberSuggestions[0]);
      } else {
        setShowCarNumberSuggestions(false);
        const driverNameInput = document.querySelector('input[placeholder="ناوی شۆفێر"]');
        if (driverNameInput) {
          driverNameInput.focus();
        }
      }
    } else if (e.key === 'Escape') {
      setShowCarNumberSuggestions(false);
      setSelectedCarSuggestionIndex(-1);
    }
  };

  const handleCarNumberSelect = (number) => {
    setCarNumber(number);
    setShowCarNumberSuggestions(false);
    setSelectedCarSuggestionIndex(-1);
    
    if (carNumberMap[number]) {
      const driverInfo = carNumberMap[number];
      setDriverName(driverInfo.driver_name || '');
      setDriverPhone(driverInfo.driver_phone || '');
      setShowDriverPhoneInput(true);
      showAlert(`زانیاری شۆفێر خۆکارانە پڕکرایەوە`, 'success', 2000);
    }
  };

  const toggleCarNumberInput = () => {
    setShowCarNumberInput(!showCarNumberInput);
    setShowCarNumberSuggestions(false);
    setSelectedCarSuggestionIndex(-1);
  };

  // Load sales data
  const loadSales = async (page = 1, append = false) => {
    try {
      if (page === 1) {
        setIsLoadingSales(true);
      } else {
        setIsLoadingMore(true);
      }

      const response = await axios.get(`http://127.0.0.1:8000/api/saleslm?page=${page}&per_page=${itemsPerPage}`);
      let newSales = [];
      
      if (response.data && response.data.data) {
        newSales = response.data.data;
        setTotalItems(response.data.total || response.data.data.length);
        setTotalPages(response.data.last_page || Math.ceil((response.data.total || response.data.data.length) / itemsPerPage));
      } else if (response.data && Array.isArray(response.data)) {
        newSales = response.data;
        setTotalItems(response.data.length);
        setTotalPages(Math.ceil(response.data.length / itemsPerPage));
      } else {
        newSales = [];
        setTotalItems(0);
        setTotalPages(1);
      }

      if (append) {
        setAllSales(prev => [...prev, ...newSales]);
      } else {
        setAllSales(newSales);
        setCurrentPage(page);
      }

      if (!newSales || newSales.length === 0 || newSales.length < itemsPerPage) {
        setHasMore(false);
      } else {
        setHasMore(true);
      }

    } catch (error) {
      console.error('Error loading sales:', error);
      showAlert('هەڵە لە بارکردنی فرۆشتنەکان', 'error');
      setAllSales([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setIsLoadingSales(false);
      setIsLoadingMore(false);
    }
  };

  // Load initial sales
  useEffect(() => {
    loadSales(1, false);
  }, []);

  // Auto load more when scrolling
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore && !isLoadingSales) {
          loadMoreData();
        }
      },
      {
        root: null,
        rootMargin: '100px',
        threshold: 0.1,
      }
    );

    if (observerRef.current) {
      observer.observe(observerRef.current);
    }

    return () => {
      if (observerRef.current) {
        observer.unobserve(observerRef.current);
      }
    };
  }, [hasMore, isLoadingMore, isLoadingSales]);

  const loadMoreData = () => {
    if (hasMore && !isLoadingMore && !isLoadingSales) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      loadSales(nextPage, true);
    }
  };

  // Load blocks data based on unit value
  useEffect(() => {
    const loadBlockData = async () => {
      try {
        const response = await axios.get(apiUrl);
        const data = response.data;

        if (!Array.isArray(data) || data.length < 2) {
          showAlert('داتاکان  ناتوانرێت بدۆزرێتەوە', 'error');
          return;
        }

        const selectedBlock = formData.unit === '1' ? data[1] : data[0];
        setBlock(selectedBlock);

        console.log(`Loaded block for unit ${formData.unit}:`, selectedBlock);
      } catch (error) {
        console.error('Error loading block data:', error);
        showAlert('هەڵە لە بارکردنی داتاکان ', 'error');
      }
    };

    if (formData.unit) {
      loadBlockData();
    }
  }, [formData.unit, apiUrl]);

  // Extract unique customer names, driver names, and phones from sales data
  useEffect(() => {
    const customers = [...new Set(safeSales
      .map(sale => sale.customer_name)
      .filter(name => name && name.trim() !== '')
    )].sort();
    setExistingCustomers(customers);

    const driverNames = [...new Set(safeSales
      .map(sale => sale.driver_name)
      .filter(name => name && name.trim() !== '')
    )].sort();
    setExistingDriverNames(driverNames);

    const driverPhones = [...new Set(safeSales
      .map(sale => sale.driver_phone)
      .filter(phone => phone && phone.trim() !== '')
    )].sort();
    setExistingDriverPhones(driverPhones);

    const customerPhones = [...new Set(safeSales
      .map(sale => sale.customer_phone)
      .filter(phone => phone && phone.trim() !== '')
    )].sort();
    setExistingCustomerPhones(customerPhones);

    const carNumbers = [...new Set(safeSales
      .map(sale => sale.car_number)
      .filter(number => number && number.trim() !== '')
    )].sort();
    setPreviousCarNumbers(carNumbers);

    const customerPhoneMap = {};
    const driverInfoMap = {};
    const carNumberMap = {};
    const customerTypeMap = {};
    
    safeSales.forEach(sale => {
      if (sale.customer_name && sale.customer_phone) {
        customerPhoneMap[sale.customer_name] = sale.customer_phone;
      }
      
      if (sale.driver_name && sale.driver_phone) {
        driverInfoMap[sale.driver_name] = sale.driver_phone;
      }
      
      if (sale.car_number && (sale.driver_name || sale.driver_phone)) {
        carNumberMap[sale.car_number] = {
          driver_name: sale.driver_name || '',
          driver_phone: sale.driver_phone || ''
        };
      }

      if (sale.customer_name && sale.unit) {
        customerTypeMap[sale.customer_name] = sale.unit;
      }
    });
    
    setCustomerPhoneMap(customerPhoneMap);
    setDriverInfoMap(driverInfoMap);
    setCarNumberMap(carNumberMap);
    setCustomerTypeMap(customerTypeMap);
  }, [safeSales]);

  // Update customer suggestions based on input
  useEffect(() => {
    if (formData.customer_name.trim() === '') {
      setCustomerSuggestions(existingCustomers.slice(0, 5));
    } else {
      const filtered = existingCustomers.filter(customer =>
        customer.toLowerCase().includes(formData.customer_name.toLowerCase())
      );
      setCustomerSuggestions(filtered.slice(0, 5));
    }
  }, [formData.customer_name, existingCustomers]);

  // Update driver name suggestions
  useEffect(() => {
    if (driverName.trim() === '') {
      setDriverNameSuggestions(existingDriverNames.slice(0, 5));
    } else {
      const filtered = existingDriverNames.filter(name =>
        name.toLowerCase().includes(driverName.toLowerCase())
      );
      setDriverNameSuggestions(filtered.slice(0, 5));
    }
  }, [driverName, existingDriverNames]);

  // Update driver phone suggestions
  useEffect(() => {
    if (driverPhone.trim() === '') {
      setDriverPhoneSuggestions(existingDriverPhones.slice(0, 5));
    } else {
      const filtered = existingDriverPhones.filter(phone =>
        phone.includes(driverPhone)
      );
      setDriverPhoneSuggestions(filtered.slice(0, 5));
    }
  }, [driverPhone, existingDriverPhones]);

  // Update customer phone suggestions
  useEffect(() => {
    if (phoneNumber.trim() === '') {
      setCustomerPhoneSuggestions(existingCustomerPhones.slice(0, 5));
    } else {
      const filtered = existingCustomerPhones.filter(phone =>
        phone.includes(phoneNumber)
      );
      setCustomerPhoneSuggestions(filtered.slice(0, 5));
    }
  }, [phoneNumber, existingCustomerPhones]);

  // Filter sales when filters change
  useEffect(() => {
    let filtered = safeSales;
    
    if (filterDate) {
      filtered = filtered.filter(sale => sale.date === filterDate);
    }
    
    if (filterCustomer) {
      filtered = filtered.filter(sale => 
        sale.customer_name?.toLowerCase().includes(filterCustomer.toLowerCase())
      );
    }
    
    if (filterDriverOrCar) {
      filtered = filtered.filter(sale => 
        sale.driver_name?.toLowerCase().includes(filterDriverOrCar.toLowerCase()) ||
        sale.car_number?.toLowerCase().includes(filterDriverOrCar.toLowerCase())
      );
    }
    
    if (filterPaymentType) {
      filtered = filtered.filter(sale => 
        sale.payment_type === filterPaymentType
      );
    }
    
    setFilteredSales(filtered);
  }, [safeSales, filterDate, filterCustomer, filterDriverOrCar, filterPaymentType]);

  // Reset sales filters function
  const resetSalesFilters = () => {
    setFilterDate('');
    setFilterCustomer('');
    setFilterDriverOrCar('');
    setFilterPaymentType('');
    loadSales(1, false);
  };

  // Pagination calculations
  const displaySales = filteredSales.length > 0 ? filteredSales : safeSales;
  const displayTotalPages = Math.ceil(displaySales.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentSales = displaySales.slice(startIndex, endIndex);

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

  // Server-side pagination handler
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      loadSales(newPage, false);
    }
  };

  // Generate page numbers for pagination
  const generatePageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    
    return pages;
  };

  // Calculate total amount
  useEffect(() => {
    const quantity = parseFloat(formData.quantity) || 0;
    const price = parseFloat(formData.price) || 0;
    const total = quantity * price;
    
    setFormData(prev => ({
      ...prev,
      total_amount: total.toString()
    }));
  }, [formData.quantity, formData.price]);

  // Product types with image icons
  const productTypes = [
    { id: 3, name: 'لم', icon: '20251022_233528 (1).png', category: 'ئەکسسوارات' },

    { id: 4, name: 'چەو', icon: '20251022_233850.png', category: 'ئەلیکترۆنی' },
      { id: 1, name: 'بوحس', icon: '20251022_233721.png', category: 'ئەلیکترۆنی' },
    { id: 6, name: 'جەڕنوت', icon: '20251025_092911.png', category: 'ئەلیکترۆنی' },
    
  ];

  // Function to get image URL
  const getImageUrl = (filename) => {
    if (!filename) return null;
    return `http://127.0.0.1:8000/iconLM/${filename}`;
  };

  // Handle customer name input change
  const handleCustomerNameChange = (e) => {
    const value = e.target.value;
    setFormData(prev => ({
      ...prev,
      customer_name: value
    }));
    setShowCustomerSuggestions(true);
    
    if (customerTypeMap[value]) {
      setFormData(prev => ({
        ...prev,
        unit: customerTypeMap[value]
      }));
      showAlert(`جۆری کڕیار خۆکارانە پڕکرایەوە: ${customerTypeMap[value] === '1' ? 'مەحەل' : 'ئاسا'}`, 'success', 2000);
    }
  };

  // Handle customer selection from suggestions
  const handleCustomerSelect = (customer) => {
    setFormData(prev => ({
      ...prev,
      customer_name: customer
    }));
    setShowCustomerSuggestions(false);
    
    if (customerPhoneMap[customer]) {
      setPhoneNumber(customerPhoneMap[customer]);
      setShowCustomerPhoneInput(true);
    }
    
    if (customerTypeMap[customer]) {
      setFormData(prev => ({
        ...prev,
        unit: customerTypeMap[customer]
      }));
      showAlert(`جۆری کڕیار خۆکارانە پڕکرایەوە: ${customerTypeMap[customer] === '1' ? 'مەحەل' : 'ئاسا'}`, 'success', 2000);
    } else {
      setFormData(prev => ({
        ...prev,
        unit: '2'
      }));
    }
  };

  // Handle driver name input change
  const handleDriverNameChange = (e) => {
    const value = e.target.value;
    setDriverName(value);
    setShowDriverNameSuggestions(true);
    
    if (driverInfoMap[value]) {
      setDriverPhone(driverInfoMap[value]);
      setShowDriverPhoneInput(true);
      
      const carNumberEntry = Object.entries(carNumberMap).find(([carNum, info]) => 
        info.driver_name === value
      );
      if (carNumberEntry) {
        setCarNumber(carNumberEntry[0]);
        setShowCarNumberInput(true);
        showAlert(`ژمارەی سەیارە خۆکارانە پڕکرایەوە`, 'success', 2000);
      }
    }
  };

  // Handle driver name selection
  const handleDriverNameSelect = (name) => {
    setDriverName(name);
    setShowDriverNameSuggestions(false);
    
    if (driverInfoMap[name]) {
      setDriverPhone(driverInfoMap[name]);
      setShowDriverPhoneInput(true);
      
      const carNumberEntry = Object.entries(carNumberMap).find(([carNum, info]) => 
        info.driver_name === name
      );
      if (carNumberEntry) {
        setCarNumber(carNumberEntry[0]);
        setShowCarNumberInput(true);
        showAlert(`ژمارەی سەیارە و ژمارەی مۆبایل خۆکارانە پڕکرایەوە`, 'success', 2000);
      } else {
        showAlert(`ژمارەی مۆبایلی شۆفێر خۆکارانە پڕکرایەوە`, 'success', 2000);
      }
    }
  };

  // Handle driver phone input change
  const handleDriverPhoneChange = (e) => {
    const value = e.target.value;
    setDriverPhone(value);
    setShowDriverPhoneSuggestions(false);
  };

  // Handle driver phone selection
  const handleDriverPhoneSelect = (phone) => {
    setDriverPhone(phone);
    setShowDriverPhoneSuggestions(false);
  };

  // Handle customer phone input change
  const handleCustomerPhoneChange = (e) => {
    const value = e.target.value;
    setPhoneNumber(value);
    setShowCustomerPhoneSuggestions(false);
  };

  // Handle customer phone selection
  const handleCustomerPhoneSelect = (phone) => {
    setPhoneNumber(phone);
    setShowCustomerPhoneSuggestions(false);
  };

  // Toggle customer phone input visibility
  const toggleCustomerPhoneInput = () => {
    setShowCustomerPhoneInput(!showCustomerPhoneInput);
    if (!showCustomerPhoneInput) {
      setTimeout(() => {
        const customerPhoneInput = document.getElementById('customer-phone-input');
        if (customerPhoneInput) {
          customerPhoneInput.focus();
        }
      }, 100);
    }
  };

  // Toggle driver phone input visibility
  const toggleDriverPhoneInput = () => {
    setShowDriverPhoneInput(!showDriverPhoneInput);
    if (!showDriverPhoneInput) {
      setTimeout(() => {
        const driverPhoneInput = document.getElementById('driver-phone-input');
        if (driverPhoneInput) {
          driverPhoneInput.focus();
        }
      }, 100);
    }
  };

  // Open add customer modal
  const handleOpenAddCustomerModal = () => {
    setNewCustomerName(formData.customer_name);
    setShowAddCustomerModal(true);
  };

  // Save new customer from modal
  const handleSaveNewCustomer = () => {
    const nameToAdd = newCustomerName.trim();
    if (!nameToAdd) {
      showAlert('تکایە ناوی کڕیار بنووسە', 'warning');
      return;
    }

    if (!existingCustomers.includes(nameToAdd)) {
      setExistingCustomers(prev => [...prev, nameToAdd].sort());
      setFormData(prev => ({ ...prev, customer_name: nameToAdd }));
      showAlert(`ناوی کڕیار ${nameToAdd} زیادکرا`, 'success');
    } else {
      showAlert('ئەم ناوە پێشتر هەیە', 'info');
    }
    setShowAddCustomerModal(false);
    setNewCustomerName('');
  };

  const handleProductSelect = (productName) => {
    setSelectedProduct(productName);
    setFormData(prev => ({
      ...prev,
      product_type: productName
    }));
    
    if (block) {
      let price = '';
      switch (productName) {
        case 'لم':
          price = block.lm || '';
          break;
        case 'چەو':
          price = block.chaw || '';
          break;
        case 'بوحس':
          price = block.buhs|| '';
          break;
        case 'جەڕنوت':
          price = block.jarnut || '';
          break;
   
        default:
          price = '';
      }
      setFormData(prev => ({
        ...prev,
        price: price.toString()
      }));
    }
    
    setShowSalesInputs(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle price input change
  const handlePriceChange = (e) => {
    const value = e.target.value;
    setFormData(prev => ({
      ...prev,
      price: value
    }));
  };

  // FIXED: Submit sale to API with proper file handling
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);

      if (
        !formData.product_type ||
        !formData.customer_name?.trim() ||
        !formData.quantity ||
        !formData.price ||
        !formData.date ||
        !formData.payment_type
      ) {
        showAlert('تکایە هەموو خانە پێویستەکان پڕ بکەرەوە', 'warning');
        return;
      }

      // Create FormData for file upload
      const submitFormData = new FormData();

      submitFormData.append('product_type', formData.product_type);
      submitFormData.append('customer_name', formData.customer_name.trim());
      submitFormData.append('customer_phone', phoneNumber || '');
      submitFormData.append('driver_name', driverName || '');
      submitFormData.append('driver_phone', driverPhone || '');
      submitFormData.append('car_number', carNumber || '');
      submitFormData.append('quantity', parseFloat(formData.quantity));
      submitFormData.append('unit', formData.unit || '2');
      submitFormData.append('price', parseFloat(formData.price));
      submitFormData.append('total_amount',
        parseFloat(formData.total_amount) ||
        parseFloat(formData.quantity) * parseFloat(formData.price)
      );
      submitFormData.append('description', formData.description || '');
      submitFormData.append('date', formData.date);
      submitFormData.append('payment_type', formData.payment_type);
      submitFormData.append('gift', gift.toString());

      // Add wasl image if exists
      if (formData.wasl instanceof File) {
        submitFormData.append('wasl', formData.wasl);
      }

      console.log('Submitting form data with file:', formData.wasl);

      let response;
      if (editingSale) {
        response = await axios.post(
          `http://127.0.0.1:8000/api/saleslm/${editingSale.id}?_method=PUT`,
          submitFormData,
          { 
            headers: { 
              'Content-Type': 'multipart/form-data',
            } 
          }
        );

        const updatedSale = response.data?.sale || response.data;
        setAllSales(prev => prev.map(sale => sale.id === editingSale.id ? updatedSale : sale));
        setEditingSale(null);
        showAlert('فرۆشتن بە سەرکەوتوویی نوێکرایەوە', 'success');
      } else {
        response = await axios.post('http://127.0.0.1:8000/api/saleslm', submitFormData, {
          headers: { 
            'Content-Type': 'multipart/form-data',
          },
        });

        const newSale = response.data?.sale || response.data;
        setAllSales(prev => [...(Array.isArray(prev) ? prev : []), newSale]);
        showAlert('فرۆشتن بە سەرکەوتوویی زیادکرا', 'success');
      }

      resetForm();
      loadSales(1, false);

    } catch (error) {
      console.error('Error submitting sale:', error);

      if (error.response?.status === 422) {
        const errors = error.response.data.errors;
        let message = 'هەڵە لە ناردنی داتاکان:\n';
        for (let key in errors) {
          message += `• ${errors[key].join(', ')}\n`;
        }
        showAlert(message, 'error');
      } else if (error.response?.status === 500) {
        showAlert('هەڵەی ناوەوەیی سێرڤەر', 'error');
      } else {
        showAlert('هەڵە لە ناردنی فرۆشتن', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  // Update gift in formData
  useEffect(() => {
    setFormData(prev => ({ ...prev, gift: gift.toString() }));
  }, [gift]);

  // Reset form function
  const resetForm = () => {
    setFormData({
      product_type: '',
      customer_name: '',
      quantity: '',
      unit: '2',
      price: '',
      total_amount: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      payment_type: 'واسڵ',
      wasl: null,
      gift: '0'
    });
    setCustomerName('');
    setPhoneNumber('');
    setDriverName('');
    setDriverPhone('');
    setCarNumber('');
    setShowSalesInputs(false);
    setSelectedProduct('');
    setShowCustomerSuggestions(false);
    setShowDriverNameSuggestions(false);
    setShowDriverPhoneSuggestions(false);
    setShowCustomerPhoneSuggestions(false);
    setShowCustomerPhoneInput(false);
    setShowDriverPhoneInput(false);
    setShowCarNumberInput(false);
    setShowCarNumberSuggestions(false);
    setSelectedCarSuggestionIndex(-1);
    setGift(10);
    setCapturedImage(null);
  };

  // Edit sale function - FIXED image handling
  const handleEdit = (sale) => {
    setEditingSale(sale);
    setFormData({
      product_type: sale.product_type || '',
      customer_name: sale.customer_name || '',
      quantity: sale.quantity || '',
      unit: sale.unit || '2',
      price: sale.price || '',
      total_amount: sale.total_amount || '',
      description: sale.description || '',
      date: sale.date || new Date().toISOString().split('T')[0],
      payment_type: sale.payment_type || 'واسڵ',
      wasl: sale.wasl || null,
      gift: sale.gift || '0'
    });
    setCustomerName(sale.customer_name || '');
    setPhoneNumber(sale.customer_phone || '');
    setDriverName(sale.driver_name || '');
    setDriverPhone(sale.driver_phone || '');
    setCarNumber(sale.car_number || '');
    setSelectedProduct(sale.product_type || '');
    setShowSalesInputs(true);
    setGift(parseInt(sale.gift) || 10);
    
    if (sale.customer_phone) {
      setShowCustomerPhoneInput(true);
    }
    if (sale.driver_phone) {
      setShowDriverPhoneInput(true);
    }
    if (sale.car_number) {
      setShowCarNumberInput(true);
    }
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showAlert('فرۆشتن بۆ دەستکاری کردن ئامادەکرا', 'info');
  };

  // Cancel edit function
  const handleCancelEdit = () => {
    setEditingSale(null);
    resetForm();
    showAlert('دەستکاری کردن هەڵوەشایەوە', 'info');
  };

  const handleCancel = () => {
    if (editingSale) {
      handleCancelEdit();
    } else {
      resetForm();
      showAlert('فۆرم هەڵوەشایەوە', 'info');
    }
  };

  // Delete sale from API
  const deleteSale = async (id) => {
    const sale = allSales.find(s => s.id === id);

    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4';
    modal.innerHTML = `
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full animate-fade-in">
        <div class="p-6 text-center">
          <div class="w-16 h-16 mx-auto mb-4 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
            <span class="text-2xl">🗑️</span>
          </div>

          <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2">
            دڵنیای لە سڕینەوەی ئەم فرۆشتە؟
          </h3>

          ${sale ? `
            <div class="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-lg p-3 mb-4">
              <p class="text-sm font-semibold text-red-800 dark:text-red-300">${sale.product_type}</p>
              <p class="text-sm text-gray-600 dark:text-gray-400">${sale.customer_name}</p>
              <p class="text-sm font-medium text-red-600 dark:text-red-400 mt-2">${sale.total_amount} د.</p>
            </div>
          ` : ''}

          <p class="text-sm text-red-600 dark:text-red-400 font-medium">⚠️ ئەم کردارە ناگەڕێتەوە!</p>
        </div>

        <div class="flex border-t border-gray-200 dark:border-gray-700">
          <button 
            id="cancelDelete"
            class="flex-1 py-4 px-6 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 rounded-bl-2xl transition-colors duration-200"
          >
            پاشگەزبوونەوە
          </button>
          <button 
            id="confirmDelete"
            class="flex-1 py-4 px-6 text-red-600 dark:text-red-400 font-medium hover:bg-red-50 dark:hover:bg-red-900/20 rounded-br-2xl transition-colors duration-200"
          >
            بەڵێ، بسڕەوە
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    return new Promise((resolve) => {
      const confirmBtn = modal.querySelector('#confirmDelete');
      const cancelBtn = modal.querySelector('#cancelDelete');

      const cleanup = () => modal.remove();

      confirmBtn.addEventListener('click', () => {
        cleanup();
        resolve(true);
      });
      cancelBtn.addEventListener('click', () => {
        cleanup();
        resolve(false);
      });
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          cleanup();
          resolve(false);
        }
      });
    }).then(async (confirmed) => {
      if (!confirmed) return;

      try {
        await axios.delete(`http://127.0.0.1:8000/api/saleslm/${id}`);
        setAllSales(prev => prev.filter(sale => sale.id !== id));
        showAlert('فرۆشتن بە سەرکەوتوویی سڕایەوە ✅', 'success');
      } catch (error) {
        console.error('Error deleting sale:', error);
        showAlert('هەڵە لە سڕینەوەی فرۆشتن ❌', 'error');
      }
    });
  };

  // Save and Print Function - UPDATED to include wasl image
  const handleSaveAndPrint = async () => {
    if (!formData.product_type || !formData.customer_name?.trim() || !formData.quantity || !formData.price || !formData.date || !formData.payment_type) {
      showAlert('تکایە هەموو خانە پێویستەکان پڕ بکەرەوە', 'warning');
      return;
    }

    try {
      setLoading(true);

      const submitFormData = new FormData();

      submitFormData.append('product_type', formData.product_type);
      submitFormData.append('customer_name', formData.customer_name.trim());
      submitFormData.append('customer_phone', phoneNumber || '');
      submitFormData.append('driver_name', driverName || '');
      submitFormData.append('driver_phone', driverPhone || '');
      submitFormData.append('car_number', carNumber || '');
      submitFormData.append('quantity', parseFloat(formData.quantity));
      submitFormData.append('unit', formData.unit || '2');
      submitFormData.append('price', parseFloat(formData.price));
      submitFormData.append('total_amount', parseFloat(formData.total_amount) || parseFloat(formData.quantity) * parseFloat(formData.price));
      submitFormData.append('description', formData.description || '');
      submitFormData.append('date', formData.date);
      submitFormData.append('payment_type', formData.payment_type);
      submitFormData.append('gift', gift.toString());

      // Add wasl image if exists
      if (formData.wasl instanceof File) {
        submitFormData.append('wasl', formData.wasl);
      }

      let response;
      if (editingSale) {
        response = await axios.post(
          `http://127.0.0.1:8000/api/saleslm/${editingSale.id}?_method=PUT`,
          submitFormData,
          { 
            headers: { 
              'Content-Type': 'multipart/form-data',
            } 
          }
        );
        const updatedSale = response.data?.sale || response.data;
        setAllSales(prev => prev.map(sale => sale.id === editingSale.id ? updatedSale : sale));
        setEditingSale(null);
        showAlert('فرۆشتن بە سەرکەوتوویی نوێکرایەوە', 'success');
        
        setSelectedSaleForReceipt(updatedSale);
      } else {
        response = await axios.post('http://127.0.0.1:8000/api/saleslm', submitFormData, {
          headers: { 
            'Content-Type': 'multipart/form-data',
          },
        });
        const newSale = response.data?.sale || response.data;
        setAllSales(prev => [...(Array.isArray(prev) ? prev : []), newSale]);
        showAlert('فرۆشتن بە سەرکەوتوویی زیادکرا', 'success');
        
        setSelectedSaleForReceipt(newSale);
      }

      await loadSales(1, false);

      setTimeout(() => {
        if (editingSale) {
          handlePrintReceipt(selectedSaleForReceipt);
        } else {
          setShowFormReceipt(true);
          setTimeout(() => {
            handlePrintFormReceipt();
          }, 500);
        }
      }, 1000);

    } catch (error) {
      console.error('Error saving sale:', error);
      
      if (error.response?.status === 422) {
        const errors = error.response.data.errors;
        let message = 'هەڵە لە ناردنی داتاکان:\n';
        for (let key in errors) {
          message += `• ${errors[key].join(', ')}\n`;
        }
        showAlert(message, 'error');
      } else if (error.response?.status === 500) {
        showAlert('هەڵەی ناوەوەیی سێرڤەر', 'error');
      } else {
        showAlert('هەڵە لە ناردنی فرۆشتن', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

   const handlePrintFormReceipt = () => {
    if (!formData.product_type || !formData.customer_name?.trim()) {
      showAlert('تکایە سەرەتا زانیاریەکان پڕ بکەرەوە', 'warning');
      return;
    }
    
    setTimeout(() => {
      const receiptContent = document.getElementById('form-receipt-content');
      if (receiptContent) {
        // Clone and modify content for printing
        const printContent = receiptContent.cloneNode(true);
        
        // Make all hidden elements visible for print
        const hiddenElements = printContent.querySelectorAll('.hidden');
        hiddenElements.forEach(el => {
          el.classList.remove('hidden');
          el.style.display = 'flex !important';
        });
        
        // Remove interactive elements
        const buttons = printContent.querySelectorAll('button');
        buttons.forEach(button => button.remove());
        
        const printWindow = window.open('', '_blank', 'width=400,height=700');
        
        printWindow.document.write(`
          <!DOCTYPE html>
          <html dir="rtl" lang="ku">
          <head>
            <title>رسیتی فرۆشتن - ${formData.customer_name}</title>
            <meta charset="utf-8">
            <style>
              /* Critical print styles */
              * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
                color-adjust: exact !important;
                box-sizing: border-box;
              }
              
              @media print {
                @page {
                  margin: 0.2cm;
                  size: auto;
                }
                body {
                  margin: 0 !important;
                  padding: 0 !important;
                  background: white !important;
                  -webkit-print-color-adjust: exact;
                }
                .print-only { display: block !important; }
              }
              
              body {
                margin: 0;
                padding: 10px;
                font-family: Arial, sans-serif;
                background: white;
                direction: rtl;
                width: 100%;
              }
              
              /* Preserve ALL original Tailwind styles */
              .bg-white { background: white !important; }
              .bg-gray-50 { background: #f9fafb !important; }
              .bg-gradient-to-br { 
                background: linear-gradient(135deg, #ffffff 0%, #f9fafb 100%) !important;
              }
              .from-gray-400 { background-color: #9ca3af !important; }
              .to-gray-600 { background-color: #4b5563 !important; }
              
              /* Text colors */
              .text-red-600 { color: #dc2626 !important; }
              .text-blue-600 { color: #2563eb !important; }
              .text-black { color: #000000 !important; }
              .text-gray-600 { color: #4b5563 !important; }
              .text-gray-800 { color: #1f2937 !important; }
              
              /* Borders */
              .border { border-width: 1px !important; border-style: solid !important; }
              .border-black { border-color: #000000 !important; }
              .border-gray-200 { border-color: #e5e7eb !important; }
              .border-gray-300 { border-color: #d1d5db !important; }
              .border-b { border-bottom-width: 1px !important; border-bottom-style: solid !important; }
              .border-t { border-top-width: 1px !important; border-top-style: solid !important; }
              
              /* Layout */
              .flex { display: flex !important; }
              .flex-col { flex-direction: column !important; }
              .flex-row { flex-direction: row !important; }
              .items-center { align-items: center !important; }
              .justify-center { justify-content: center !important; }
              .justify-between { justify-content: space-between !important; }
              .flex-1 { flex: 1 1 0% !important; }
              .flex-shrink-0 { flex-shrink: 0 !important; }
              
              /* Spacing */
              .p-0 { padding: 0px !important; }
              .p-1 { padding: 0.25rem !important; }
              .p-2 { padding: 0.5rem !important; }
              .p-3 { padding: 0.75rem !important; }
              .p-4 { padding: 1rem !important; }
              .px-1 { padding-left: 0.25rem !important; padding-right: 0.25rem !important; }
              .px-2 { padding-left: 0.5rem !important; padding-right: 0.5rem !important; }
              .py-0 { padding-top: 0px !important; padding-bottom: 0px !important; }
              .py-0\\.5 { padding-top: 0.125rem !important; padding-bottom: 0.125rem !important; }
              .py-1 { padding-top: 0.25rem !important; padding-bottom: 0.25rem !important; }
              .py-2 { padding-top: 0.5rem !important; padding-bottom: 0.5rem !important; }
              .pr-0\\.5 { padding-left: 0.125rem !important; }
              .pr-1 { padding-left: 0.25rem !important; }
              .pr-2 { padding-left: 0.5rem !important; }
              
              .m-0 { margin: 0px !important; }
              .mb-0 { margin-bottom: 0px !important; }
              .mb-1 { margin-bottom: 0.25rem !important; }
              .mb-2 { margin-bottom: 0.5rem !important; }
              .mb-3 { margin-bottom: 0.75rem !important; }
              .mt-0 { margin-top: 0px !important; }
              .mt-1 { margin-top: 0.25rem !important; }
              .mt-2 { margin-top: 0.5rem !important; }
              .mt-3 { margin-top: 0.75rem !important; }
              .mx-auto { margin-right: auto !important; margin-left: auto !important; }
              .mx-1 { margin-right: 0.25rem !important; margin-left: 0.25rem !important; }
              .mx-2 { margin-right: 0.5rem !important; margin-left: 0.5rem !important; }
              
              /* Sizing */
              .w-full { width: 100% !important; }
              .w-8 { width: 2rem !important; }
              .w-10 { width: 2.5rem !important; }
              .h-8 { height: 2rem !important; }
              .h-10 { height: 2.5rem !important; }
              .max-w-\\[280px\\] { max-width: 280px !important; }
              .max-w-\\[320px\\] { max-width: 320px !important; }
              .max-w-\\[360px\\] { max-width: 360px !important; }
              .max-w-full { max-width: 100% !important; }
              .min-w-\\[60px\\] { min-width: 60px !important; }
              .min-w-\\[80px\\] { min-width: 80px !important; }
              .min-w-\\[100px\\] { min-width: 100px !important; }
              .min-w-\\[120px\\] { min-width: 120px !important; }
              .min-w-full { min-width: 100% !important; }
              
              /* Typography */
              .text-\\[7px\\] { font-size: 7px !important; line-height: 1.2 !important; }
              .text-\\[8px\\] { font-size: 8px !important; line-height: 1.2 !important; }
              .text-\\[10px\\] { font-size: 10px !important; line-height: 1.3 !important; }
              .text-xs { font-size: 0.75rem !important; line-height: 1.3 !important; }
              .text-sm { font-size: 0.875rem !important; line-height: 1.4 !important; }
              .text-base { font-size: 1rem !important; line-height: 1.5 !important; }
              .text-lg { font-size: 1.125rem !important; line-height: 1.6 !important; }
              
              .font-bold { font-weight: 700 !important; }
              .font-semibold { font-weight: 600 !important; }
              
              .text-center { text-align: center !important; }
              .text-left { text-align: left !important; }
              .text-right { text-align: right !important; }
              
              /* Borders and rounding */
              .rounded-md { border-radius: 0.375rem !important; }
              .rounded-lg { border-radius: 0.5rem !important; }
              .rounded-full { border-radius: 9999px !important; }
              
              /* Shadows - keep for PDF */
              .shadow-sm { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05) !important; }
              .shadow-lg { box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1) !important; }
              
              /* Grid */
              .grid { display: grid !important; }
              .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
              .gap-0 { gap: 0px !important; }
              .gap-0\\.5 { gap: 0.125rem !important; }
              .gap-1 { gap: 0.25rem !important; }
              .gap-2 { gap: 0.5rem !important; }
              
              /* Overflow */
              .overflow-x-auto { overflow-x: auto !important; }
              
              /* Table */
              table { border-collapse: collapse !important; width: 100% !important; }
              td { padding: 0.25rem 0.5rem !important; vertical-align: top !important; }
              .align-top { vertical-align: top !important; }
              
              /* Utilities */
              .truncate { 
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                white-space: nowrap !important;
              }
              .whitespace-nowrap { white-space: nowrap !important; }
              .inline-block { display: inline-block !important; }
              
              /* Make sure all flex items are visible */
              .hidden { display: none !important; }
              .sm\\:flex { display: flex !important; }
              .sm\\:hidden { display: none !important; }
              .md\\:flex { display: flex !important; }
              .md\\:hidden { display: none !important; }
              
              /* SVG styling */
              svg { display: block; }
              svg rect { 
                vector-effect: non-scaling-stroke; 
                fill: #888 !important;
                stroke: #333 !important;
                stroke-width: 2 !important;
              }
              
              /* Print container */
              .print-container {
                width: 100%;
                max-width: 300px;
                margin: 0 auto;
                background: white;
                padding: 10px;
              }
              
              /* Force visibility for print */
              .force-show {
                display: flex !important;
              }
              
              /* Ensure borders print correctly */
              .border-collapse {
                border-collapse: collapse !important;
              }
              
              /* Specific element fixes */
              .bg-gradient-to-br.from-white.to-gray-50 {
                background: linear-gradient(135deg, #ffffff 0%, #f9fafb 100%) !important;
              }
              
              .bg-gradient-to-br.from-gray-400.to-gray-600 {
                background: linear-gradient(135deg, #9ca3af 0%, #4b5563 100%) !important;
              }
            </style>
          </head>
          <body>
            <div class="print-container">
              ${printContent.innerHTML}
            </div>
            <script>
              // Force all hidden elements to be visible
              document.addEventListener('DOMContentLoaded', function() {
                // Show all elements that should be visible in print
                const hiddenElements = document.querySelectorAll('.hidden');
                hiddenElements.forEach(el => {
                  el.style.display = 'flex';
                  el.classList.remove('hidden');
                });
                
                // Force print color adjustment
                const style = document.createElement('style');
                style.textContent = \`
                  * {
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                    color-adjust: exact !important;
                  }
                  @media print {
                    .hidden { display: flex !important; }
                    .sm\\\\:flex { display: flex !important; }
                    .md\\\\:flex { display: flex !important; }
                  }
                \`;
                document.head.appendChild(style);
              });
            </script>
          </body>
          </html>
        `);
        
        printWindow.document.close();
        
        // Wait for content to load then print
        setTimeout(() => {
          printWindow.focus();
          printWindow.print();
          
          // Close window after print
          const closeWindow = () => {
            printWindow.close();
            setShowFormReceipt(false);
          };
          
          // Handle print completion
          printWindow.onafterprint = closeWindow;
          
          // Fallback for browsers that don't support onafterprint
          setTimeout(() => {
            if (!printWindow.closed) {
              printWindow.close();
              setShowFormReceipt(false);
            }
          }, 3000);
          
        }, 1000);
      }
    }, 100);
  };

  // For existing sales receipts
  const handlePrintReceipt = (sale) => {
    setSelectedSaleForReceipt(sale);
    setShowReceipt(true);
    
    setTimeout(() => {
      const receiptContent = document.getElementById('receipt-content');
      if (!receiptContent) {
        console.error('Receipt content not found');
        return;
      }

      // Clone and modify content for printing
      const printContent = receiptContent.cloneNode(true);
      
      // Make all hidden elements visible for print
      const hiddenElements = printContent.querySelectorAll('.hidden');
      hiddenElements.forEach(el => {
        el.classList.remove('hidden');
        el.style.display = 'flex !important';
      });
      
      // Remove interactive elements
      const buttons = printContent.querySelectorAll('button');
      buttons.forEach(button => button.remove());

      const printWindow = window.open('', '_blank', 'width=400,height=700');
      
      const receiptHTML = `
        <!DOCTYPE html>
        <html dir="rtl" lang="ku">
        <head>
          <title>رسید - ${sale.customer_name || 'مشتری'}</title>
          <meta charset="utf-8">
          <style>
            /* Include the EXACT same CSS styles as above */
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
              box-sizing: border-box;
            }
            
            @media print {
              @page {
                margin: 0.2cm;
                size: auto;
              }
              body {
                margin: 0 !important;
                padding: 0 !important;
                background: white !important;
                -webkit-print-color-adjust: exact;
              }
              .print-only { display: block !important; }
            }
            
            body {
              margin: 0;
              padding: 10px;
              font-family: Arial, sans-serif;
              background: white;
              direction: rtl;
              width: 100%;
            }
            
            /* Include ALL the same CSS classes from above */
            .bg-white { background: white !important; }
            .bg-gray-50 { background: #f9fafb !important; }
            .bg-gradient-to-br { 
              background: linear-gradient(135deg, #ffffff 0%, #f9fafb 100%) !important;
            }
            .from-gray-400 { background-color: #9ca3af !important; }
            .to-gray-600 { background-color: #4b5563 !important; }
            .text-red-600 { color: #dc2626 !important; }
            .text-blue-600 { color: #2563eb !important; }
            .text-black { color: #000000 !important; }
            .text-gray-600 { color: #4b5563 !important; }
            .text-gray-800 { color: #1f2937 !important; }
            .border { border-width: 1px !important; border-style: solid !important; }
            .border-black { border-color: #000000 !important; }
            .border-gray-200 { border-color: #e5e7eb !important; }
            .border-gray-300 { border-color: #d1d5db !important; }
            .border-b { border-bottom-width: 1px !important; border-bottom-style: solid !important; }
            .border-t { border-top-width: 1px !important; border-top-style: solid !important; }
            .flex { display: flex !important; }
            .flex-col { flex-direction: column !important; }
            .flex-row { flex-direction: row !important; }
            .items-center { align-items: center !important; }
            .justify-center { justify-content: center !important; }
            .justify-between { justify-content: space-between !important; }
            .flex-1 { flex: 1 1 0% !important; }
            .flex-shrink-0 { flex-shrink: 0 !important; }
            .p-0 { padding: 0px !important; }
            .p-1 { padding: 0.25rem !important; }
            .p-2 { padding: 0.5rem !important; }
            .p-3 { padding: 0.75rem !important; }
            .p-4 { padding: 1rem !important; }
            .px-1 { padding-left: 0.25rem !important; padding-right: 0.25rem !important; }
            .px-2 { padding-left: 0.5rem !important; padding-right: 0.5rem !important; }
            .py-0 { padding-top: 0px !important; padding-bottom: 0px !important; }
            .py-0\\.5 { padding-top: 0.125rem !important; padding-bottom: 0.125rem !important; }
            .py-1 { padding-top: 0.25rem !important; padding-bottom: 0.25rem !important; }
            .py-2 { padding-top: 0.5rem !important; padding-bottom: 0.5rem !important; }
            .pr-0\\.5 { padding-left: 0.125rem !important; }
            .pr-1 { padding-left: 0.25rem !important; }
            .pr-2 { padding-left: 0.5rem !important; }
            .m-0 { margin: 0px !important; }
            .mb-0 { margin-bottom: 0px !important; }
            .mb-1 { margin-bottom: 0.25rem !important; }
            .mb-2 { margin-bottom: 0.5rem !important; }
            .mb-3 { margin-bottom: 0.75rem !important; }
            .mt-0 { margin-top: 0px !important; }
            .mt-1 { margin-top: 0.25rem !important; }
            .mt-2 { margin-top: 0.5rem !important; }
            .mt-3 { margin-top: 0.75rem !important; }
            .mx-auto { margin-right: auto !important; margin-left: auto !important; }
            .mx-1 { margin-right: 0.25rem !important; margin-left: 0.25rem !important; }
            .mx-2 { margin-right: 0.5rem !important; margin-left: 0.5rem !important; }
            .w-full { width: 100% !important; }
            .w-8 { width: 2rem !important; }
            .w-10 { width: 2.5rem !important; }
            .h-8 { height: 2rem !important; }
            .h-10 { height: 2.5rem !important; }
            .max-w-\\[280px\\] { max-width: 280px !important; }
            .max-w-\\[320px\\] { max-width: 320px !important; }
            .max-w-\\[360px\\] { max-width: 360px !important; }
            .max-w-full { max-width: 100% !important; }
            .min-w-\\[60px\\] { min-width: 60px !important; }
            .min-w-\\[80px\\] { min-width: 80px !important; }
            .min-w-\\[100px\\] { min-width: 100px !important; }
            .min-w-\\[120px\\] { min-width: 120px !important; }
            .min-w-full { min-width: 100% !important; }
            .text-\\[7px\\] { font-size: 7px !important; line-height: 1.2 !important; }
            .text-\\[8px\\] { font-size: 8px !important; line-height: 1.2 !important; }
            .text-\\[10px\\] { font-size: 10px !important; line-height: 1.3 !important; }
            .text-xs { font-size: 0.75rem !important; line-height: 1.3 !important; }
            .text-sm { font-size: 0.875rem !important; line-height: 1.4 !important; }
            .text-base { font-size: 1rem !important; line-height: 1.5 !important; }
            .text-lg { font-size: 1.125rem !important; line-height: 1.6 !important; }
            .font-bold { font-weight: 700 !important; }
            .font-semibold { font-weight: 600 !important; }
            .text-center { text-align: center !important; }
            .text-left { text-align: left !important; }
            .text-right { text-align: right !important; }
            .rounded-md { border-radius: 0.375rem !important; }
            .rounded-lg { border-radius: 0.5rem !important; }
            .rounded-full { border-radius: 9999px !important; }
            .shadow-sm { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05) !important; }
            .shadow-lg { box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1) !important; }
            .grid { display: grid !important; }
            .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
            .gap-0 { gap: 0px !important; }
            .gap-0\\.5 { gap: 0.125rem !important; }
            .gap-1 { gap: 0.25rem !important; }
            .gap-2 { gap: 0.5rem !important; }
            .overflow-x-auto { overflow-x: auto !important; }
            table { border-collapse: collapse !important; width: 100% !important; }
            td { padding: 0.25rem 0.5rem !important; vertical-align: top !important; }
            .align-top { vertical-align: top !important; }
            .truncate { overflow: hidden !important; text-overflow: ellipsis !important; white-space: nowrap !important; }
            .whitespace-nowrap { white-space: nowrap !important; }
            .inline-block { display: inline-block !important; }
            .hidden { display: none !important; }
            .sm\\:flex { display: flex !important; }
            .sm\\:hidden { display: none !important; }
            .md\\:flex { display: flex !important; }
            .md\\:hidden { display: none !important; }
            svg { display: block; }
            svg rect { 
              vector-effect: non-scaling-stroke; 
              fill: #888 !important;
              stroke: #333 !important;
              stroke-width: 2 !important;
            }
            .print-container {
              width: 100%;
              max-width: 300px;
              margin: 0 auto;
              background: white;
              padding: 10px;
            }
            .force-show { display: flex !important; }
            .border-collapse { border-collapse: collapse !important; }
            .bg-gradient-to-br.from-white.to-gray-50 {
              background: linear-gradient(135deg, #ffffff 0%, #f9fafb 100%) !important;
            }
            .bg-gradient-to-br.from-gray-400.to-gray-600 {
              background: linear-gradient(135deg, #9ca3af 0%, #4b5563 100%) !important;
            }
          </style>
        </head>
        <body>
          <div class="print-container">
            ${printContent.innerHTML}
          </div>
          <script>
            document.addEventListener('DOMContentLoaded', function() {
              const hiddenElements = document.querySelectorAll('.hidden');
              hiddenElements.forEach(el => {
                el.style.display = 'flex';
                el.classList.remove('hidden');
              });
              
              const style = document.createElement('style');
              style.textContent = \`
                * {
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                  color-adjust: exact !important;
                }
                @media print {
                  .hidden { display: flex !important; }
                  .sm\\\\:flex { display: flex !important; }
                  .md\\\\:flex { display: flex !important; }
                }
              \`;
              document.head.appendChild(style);
            });
          </script>
        </body>
        </html>
      `;

      printWindow.document.write(receiptHTML);
      printWindow.document.close();

      // Ensure content is loaded before printing
      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
        
        // Close window after print
        const closeAfterPrint = () => {
          printWindow.close();
          setShowReceipt(false);
        };
        
        // Handle print completion
        printWindow.onafterprint = closeAfterPrint;
        
        // Fallback for browsers that don't support onafterprint
        setTimeout(() => {
          if (!printWindow.closed) {
            printWindow.close();
            setShowReceipt(false);
          }
        }, 3000);
        
      }, 1000);
    }, 100);
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString('ar-IQ');
    } catch (error) {
      return dateString;
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US').format(parseFloat(amount || 0));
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

  // Image fallback component
  const ProductImage = ({ product, className = "" }) => {
    const [imgError, setImgError] = useState(false);
    
    if (imgError || !product.icon) {
      return (
        <div className={`flex items-center justify-center ${className}`}>
          <span className="text-lg">📦</span>
        </div>
      );
    }
    
    return (
      <img 
        src={getImageUrl(product.icon)} 
        alt={product.name}
        className={className}
        onError={() => setImgError(true)}
      />
    );
  };

  // Close all dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.car-number-input-container')) {
        setShowCarNumberSuggestions(false);
        setSelectedCarSuggestionIndex(-1);
      }
      if (!event.target.closest('.customer-suggestions-container')) {
        setShowCustomerSuggestions(false);
      }
      if (!event.target.closest('.driver-name-suggestions-container')) {
        setShowDriverNameSuggestions(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, []);

  // Main JSX structure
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
          </div>
        </div>
      )}

      {/* Camera Modal */}
      {showCamera && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full">
            <div className="p-6">
              <h3 className="text-xl font-bold text-center mb-4">📷 کامێرا - وێنەی واسڵی دەستی</h3>
              
              {!capturedImage ? (
                <div className="space-y-4">
                  {/* Live Camera Feed */}
                  <div className="relative bg-black rounded-xl overflow-hidden">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="w-full h-64 md:h-96 object-cover"
                    />
                    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
                      <button
                        onClick={capturePhoto}
                        className="w-16 h-16 bg-white rounded-full border-4 border-red-500 hover:scale-110 transition-transform duration-200"
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-center space-x-4">
                    <button
                      onClick={stopCamera}
                      className="px-6 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors"
                    >
                      ❌ داخستن
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Captured Image Preview */}
                  <div className="bg-black rounded-xl overflow-hidden">
                    <img
                      src={capturedImage}
                      alt="Captured wasl"
                      className="w-full h-64 md:h-96 object-contain"
                    />
                  </div>
                  
                  <div className="flex justify-center space-x-4">
                    <button
                      onClick={retakePhoto}
                      className="px-6 py-3 bg-yellow-500 text-white rounded-xl hover:bg-yellow-600 transition-colors"
                    >
                      🔄 وێنەیەکی تر
                    </button>
                    <button
                      onClick={savePhoto}
                      className="px-6 py-3 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors"
                    >
                      💾 پاشەکەوت کردن
                    </button>
                    <button
                      onClick={() => {
                        setCapturedImage(null);
                        setShowCamera(false);
                      }}
                      className="px-6 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors"
                    >
                      ❌ داخستن
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hidden canvas for capturing photos */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Add Customer Modal */}
      {showAddCustomerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-xl font-bold text-center mb-4">زیادکردنی کڕیاری نوێ</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    ناوی کڕیار
                  </label>
                  <input
                    type="text"
                    value={newCustomerName}
                    onChange={(e) => setNewCustomerName(e.target.value)}
                    className="w-full p-3 rounded-xl border-2 border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition duration-200"
                    placeholder="ناوی کڕیار بنووسە"
                    autoFocus
                  />
                </div>
              </div>
            </div>
            <div className="flex border-t border-gray-200">
              <button
                onClick={() => {
                  setShowAddCustomerModal(false);
                  setNewCustomerName('');
                }}
                className="flex-1 py-3 text-gray-600 hover:bg-gray-100 transition-colors"
              >
                پاشگەزبوونەوە
              </button>
              <button
                onClick={handleSaveNewCustomer}
                className="flex-1 py-3 bg-green-600 text-white hover:bg-green-700 transition-colors border-r border-gray-200"
              >
                زیادکردن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Form Receipt Modal */}
       {showFormReceipt && (
        <div className="inset-0 bg-black bg-opacity-50 flex items-center justify-center z-1 p-1 sm:p-2">
          <div className="bg-white rounded-md sm:rounded-lg shadow-lg w-full max-w-[600px] sm:max-w-[320px] md:max-w-[360px] mx-1 sm:mx-2">
            <div className="p-2 sm:p-3 md:p-4">
              <h3 className="text-sm sm:text-base md:text-lg font-bold text-center mb-2 sm:mb-3">وەسڵی فرۆشتن</h3>
              <div id="form-receipt-content" className="w-full max-w-full mx-auto bg-white p-1 sm:p-2 md:p-3 rounded-md sm:rounded-lg shadow-sm border border-gray-200 text-xs sm:text-sm">
                {/* Header */}
                <div className="bg-gradient-to-br from-white to-gray-50 border border-black rounded-md sm:rounded-lg p-1 sm:p-2 mb-2 sm:mb-3 flex flex-col sm:flex-row justify-between items-center gap-1 sm:gap-2">
                  {/* Block Images - Hidden on mobile, visible on sm and up */}
                  <div className="hidden sm:flex w-8 h-8 md:w-10 md:h-10 bg-gradient-to-br from-gray-400 to-gray-600 rounded-md flex items-center justify-center shadow-sm flex-shrink-0">
                    <svg viewBox="0 0 100 100" className="w-3/4 h-3/4">
                      <rect x="10" y="10" width="80" height="35" fill="#888" stroke="#333" strokeWidth="2"/>
                      <rect x="10" y="55" width="35" height="35" fill="#888" stroke="#333" strokeWidth="2"/>
                      <rect x="55" y="55" width="35" height="35" fill="#888" stroke="#333" strokeWidth="2"/>
                    </svg>
                  </div>
                  
                  <div className="text-center flex-1 w-full sm:min-w-[120px]">
                    <div className="text-xs sm:text-sm md:text-base font-bold text-red-600 mb-1">کارگەی بلۆک پێنجوین</div>
                    <div className="text-[10px] sm:text-xs text-black font-semibold">ئامادەی بۆ دروستکردنی</div>
                    <div className="text-[10px] sm:text-xs text-black font-semibold">هەموو جۆرە بلۆکێکی بیناسازی</div>
                    
                    <div className="grid grid-cols-2 gap-0.5 sm:gap-1 mt-1 sm:mt-2">
                      <div className="text-[8px] sm:text-[10px] font-bold text-blue-600 flex items-center justify-center gap-0.5 whitespace-nowrap">
                        <span className="text-[8px]">☎</span>
                        <span className="text-[7px] sm:text-[8px]">0750 111 2489</span>
                      </div>
                      <div className="text-[8px] sm:text-[10px] font-bold text-blue-600 flex items-center justify-center gap-0.5 whitespace-nowrap">
                        <span className="text-[8px]">☎</span>
                        <span className="text-[7px] sm:text-[8px]">0770 157 8031</span>
                      </div>
                      <div className="text-[8px] sm:text-[10px] font-bold text-blue-600 flex items-center justify-center gap-0.5 whitespace-nowrap">
                        <span className="text-[8px]">☎</span>
                        <span className="text-[7px] sm:text-[8px]">0750 111 5292</span>
                      </div>
                      <div className="text-[8px] sm:text-[10px] font-bold text-blue-600 flex items-center justify-center gap-0.5 whitespace-nowrap">
                        <span className="text-[8px]">☎</span>
                        <span className="text-[7px] sm:text-[8px]">0770 120 3072</span>
                      </div>
                    </div>
                    
                    <div className="text-[8px] sm:text-[10px] text-red-600 mt-1 font-bold">ناونیشان: پێنجوین - ناوچەی پیشەسازی</div>
                  </div>
                  
                  <div className="hidden sm:flex w-8 h-8 md:w-10 md:h-10 bg-gradient-to-br from-gray-400 to-gray-600 rounded-md flex items-center justify-center shadow-sm flex-shrink-0">
                    <svg viewBox="0 0 100 100" className="w-3/4 h-3/4">
                      <rect x="10" y="30" width="35" height="60" fill="#666" stroke="#333" strokeWidth="2"/>
                      <rect x="55" y="30" width="35" height="60" fill="#666" stroke="#333" strokeWidth="2"/>
                      <rect x="32.5" y="10" width="35" height="60" fill="#777" stroke="#333" strokeWidth="2"/>
                    </svg>
                  </div>
                </div>

                {/* Invoice Details */}
                <div className="flex flex-col sm:flex-row flex-wrap justify-between gap-1 sm:gap-2 mb-2 sm:mb-3 p-1 sm:p-2 bg-gray-50 rounded-md">
                  <div className="flex gap-1 sm:gap-2 flex-1 min-w-full sm:min-w-[100px] mb-1 sm:mb-0">
                    <span className="font-bold text-[10px] sm:text-xs whitespace-nowrap">بەرێز:</span>
                    <span className="flex-1 min-w-[60px] sm:min-w-[80px] border-b border-gray-300 text-[10px] sm:text-xs pb-0.5 truncate">{formData.customer_name}</span>
                  </div>
                  <div className="flex gap-1 sm:gap-2 flex-1 min-w-full sm:min-w-[100px] mb-1 sm:mb-0">
                    <span className="font-bold text-[10px] sm:text-xs whitespace-nowrap">بەروار:</span>
                    <span className="flex-1 min-w-[60px] sm:min-w-[80px] border-b border-gray-300 text-[10px] sm:text-xs pb-0.5">{formatDate(formData.date)}</span>
                  </div>
                  {phoneNumber && (
                    <div className="flex gap-1 sm:gap-2 flex-1 min-w-full sm:min-w-[100px]">
                      <span className="font-bold text-[10px] sm:text-xs whitespace-nowrap">مۆبایل:</span>
                      <span className="flex-1 min-w-[60px] sm:min-w-[80px] border-b border-gray-300 text-[10px] sm:text-xs pb-0.5 truncate">{phoneNumber}</span>
                    </div>
                  )}
                </div>

                <div className="font-bold text-[10px] sm:text-xs mb-1 sm:mb-2 px-1 sm:px-2">زنجیرە: {getReceiptSeries(formData.customer_name)}</div>

                {/* Items Table */}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse mb-2 sm:mb-3 min-w-[240px]">
                    <tbody>
                      <tr className="border-b border-black">
                        <td className="p-0.5 sm:p-1 md:p-2 align-top">
                          <span className="bg-white border border-black rounded-full px-1 sm:px-2 py-0.5 sm:py-1 font-bold inline-block min-w-[60px] sm:min-w-[80px] text-center text-[8px] sm:text-[10px]">
                            جۆری بلۆک
                          </span>
                        </td>
                        <td className="p-0.5 sm:p-1 md:p-2 pr-0.5 sm:pr-1 w-3/5 text-[8px] sm:text-[10px] align-top">{formData.product_type}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="p-0.5 sm:p-1 md:p-2 align-top">
                          <span className="bg-white border border-black rounded-full px-1 sm:px-2 py-0.5 sm:py-1 font-bold inline-block min-w-[60px] sm:min-w-[80px] text-center text-[8px] sm:text-[10px]">
                            ژمارەی بلۆک
                          </span>
                        </td>
                        <td className="p-0.5 sm:p-1 md:p-2 pr-0.5 sm:pr-1 w-3/5 text-[8px] sm:text-[10px] align-top">{formData.quantity}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="p-0.5 sm:p-1 md:p-2 align-top">
                          <span className="bg-white border border-black rounded-full px-1 sm:px-2 py-0.5 sm:py-1 font-bold inline-block min-w-[60px] sm:min-w-[80px] text-center text-[8px] sm:text-[10px]">
                            نرخی شۆفێر
                          </span>
                        </td>
                        <td className="p-0.5 sm:p-1 md:p-2 pr-0.5 sm:pr-1 w-3/5 text-[8px] sm:text-[10px] align-top">
                          {driverName && (
                            <div>
                              <div className="text-[8px] sm:text-[10px]">{driverName}</div>
                              {driverPhone && <div className="text-[7px] sm:text-[8px]">📞 {driverPhone}</div>}
                              {carNumber && <div className="text-[7px] sm:text-[8px]">🚗 {carNumber}</div>}
                            </div>
                          )}
                        </td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="p-0.5 sm:p-1 md:p-2 align-top">
                          <span className="bg-white border border-black rounded-full px-1 sm:px-2 py-0.5 sm:py-1 font-bold inline-block min-w-[60px] sm:min-w-[80px] text-center text-[8px] sm:text-[10px]">
                            نرخ
                          </span>
                        </td>
                        <td className="p-0.5 sm:p-1 md:p-2 pr-0.5 sm:pr-1 w-3/5 text-[8px] sm:text-[10px] align-top">{formatCurrency(formData.price)} د.</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="p-0.5 sm:p-1 md:p-2 align-top">
                          <span className="bg-white border border-black rounded-full px-1 sm:px-2 py-0.5 sm:py-1 font-bold inline-block min-w-[60px] sm:min-w-[80px] text-center text-[8px] sm:text-[10px]">
                            رۆژ
                          </span>
                        </td>
                        <td className="p-0.5 sm:p-1 md:p-2 pr-0.5 sm:pr-1 w-3/5 text-[8px] sm:text-[10px] align-top">{formatDate(formData.date)}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="p-0.5 sm:p-1 md:p-2 align-top">
                          <span className="bg-white border border-black rounded-full px-1 sm:px-2 py-0.5 sm:py-1 font-bold inline-block min-w-[60px] sm:min-w-[80px] text-center text-[8px] sm:text-[10px]">
                            تێبینی
                          </span>
                        </td>
                        <td className="p-0.5 sm:p-1 md:p-2 pr-0.5 sm:pr-1 w-3/5 text-[8px] sm:text-[10px] align-top">{formData.description || '-'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Total Section */}
                <div className="flex flex-col sm:flex-row flex-wrap justify-between items-center gap-1 sm:gap-2 mt-2 sm:mt-3 p-1 sm:p-2 bg-gray-50 rounded-md">
                  <div className="border border-black rounded-md p-1 sm:p-2 flex-1 min-w-full sm:min-w-[120px] text-center mb-1 sm:mb-0">
                    <div className="text-[10px] sm:text-xs font-bold mb-1 sm:mb-2">کۆی گشتی</div>
                    <div className="border-b border-black mt-0.5 sm:mt-1 pb-0.5 sm:pb-1 text-[8px] sm:text-[10px]">
                      {formatCurrency(formData.total_amount)} دینار
                    </div>
                  </div>
                  <div className="border border-black rounded-md p-1 sm:p-2 flex-1 min-w-full sm:min-w-[120px] text-center">
                    <div className="text-[10px] sm:text-xs font-bold mb-1 sm:mb-2">جۆری پارەدان</div>
                    <div className="border-b border-black mt-0.5 sm:mt-1 pb-0.5 sm:pb-1 text-[8px] sm:text-[10px]">
                      {formData.payment_type === 'واسڵ' ? 'واسڵ کراوە' : 'واسڵ نەکراوە'}
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex flex-col sm:flex-row flex-wrap justify-between gap-1 sm:gap-2 mt-2 sm:mt-3 pt-1 sm:pt-2 border-t border-gray-300">
                  <div className="text-center flex-1 min-w-full sm:min-w-[80px] mb-1 sm:mb-0">
                    <div className="text-[8px] sm:text-[10px] text-gray-600 mb-0.5">ئیمزا</div>
                    <div className="text-[8px] sm:text-[10px] font-bold">_________</div>
                  </div>
                  <div className="text-center flex-1 min-w-full sm:min-w-[80px] mb-1 sm:mb-0">
                    <div className="text-[8px] sm:text-[10px] text-gray-600 mb-0.5">هەژار نەیمەوە</div>
                    <div className="text-[7px] sm:text-[8px] font-bold">0750 334 96 35<br/>0770 334 96 96</div>
                  </div>
                  <div className="text-center flex-1 min-w-full sm:min-w-[80px]">
                    <div className="text-[8px] sm:text-[10px] text-gray-600">چاپ ساختەكاری</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex border-t border-gray-200">
              <button
                onClick={() => setShowFormReceipt(false)}
                className="flex-1 py-1 sm:py-2 text-[10px] sm:text-xs text-gray-600 hover:bg-gray-100 transition-colors"
              >
                داخستن
              </button>
              <button
                onClick={handlePrintFormReceipt}
                className="flex-1 py-1 sm:py-2 text-[10px] sm:text-xs bg-green-600 text-white hover:bg-green-700 transition-colors border-r border-gray-200"
              >
                چاپ کردن
              </button>
            </div>
          </div>
        </div>
      )}

      {showReceipt && selectedSaleForReceipt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex overflow-y-auto items-center justify-center z-50 p-1 sm:p-2" dir='ltr'>
          <div className="bg-white rounded-md sm:rounded-lg shadow-lg w-full max-w-[600px] sm:max-w-[320px] md:max-w-[360px] mx-1 sm:mx-2">
            <div className="p-2 sm:p-3 md:p-4">
              <h3 className="text-sm sm:text-base md:text-lg font-bold text-center mb-2 sm:mb-3">رسیتی فرۆشتن</h3>
              <div id="receipt-content" className="w-full max-w-full mx-auto bg-white p-1 sm:p-2 md:p-3 rounded-md sm:rounded-lg shadow-sm border border-gray-200 text-xs sm:text-sm">
                {/* Header - Same structure as above but with selectedSaleForReceipt data */}
                <div className="bg-gradient-to-br from-white to-gray-50 border border-black rounded-md sm:rounded-lg p-1 sm:p-2 mb-2 sm:mb-3 flex flex-col sm:flex-row justify-between items-center gap-1 sm:gap-2">
                  <div className="hidden sm:flex w-8 h-8 md:w-10 md:h-10 bg-gradient-to-br from-gray-400 to-gray-600 rounded-md flex items-center justify-center shadow-sm flex-shrink-0">
                    <svg viewBox="0 0 100 100" className="w-3/4 h-3/4">
                      <rect x="15" y="10" width="80" height="35" fill="#888" stroke="#333" strokeWidth="2"/>
                      <rect x="15" y="55" width="35" height="35" fill="#888" stroke="#333" strokeWidth="2"/>
                      <rect x="55" y="55" width="35" height="35" fill="#888" stroke="#333" strokeWidth="2"/>
                    </svg>
                  </div>
                  
                  <div className="text-center flex-1 w-full sm:min-w-[120px]">
                    <div className="text-xs sm:text-sm md:text-base font-bold text-red-600 mb-1">کارگەی بلۆک پێنجوین</div>
                    <div className="text-[10px] sm:text-xs text-black font-semibold">ئامادەی بۆ دروستکردنی</div>
                    <div className="text-[10px] sm:text-xs text-black font-semibold">هەموو جۆرە بلۆکێکی بیناسازی</div>
                    
                    <div className="grid grid-cols-2 gap-0.5 sm:gap-1 mt-1 sm:mt-2">
                      <div className="text-[8px] sm:text-[10px] font-bold text-blue-600 flex items-center justify-center gap-0.5 whitespace-nowrap">
                        <span className="text-[8px]">☎</span>
                        <span className="text-[7px] sm:text-[8px]">0750 111 2489</span>
                      </div>
                      <div className="text-[8px] sm:text-[10px] font-bold text-blue-600 flex items-center justify-center gap-0.5 whitespace-nowrap">
                        <span className="text-[8px]">☎</span>
                        <span className="text-[7px] sm:text-[8px]">0770 157 8031</span>
                      </div>
                      <div className="text-[8px] sm:text-[10px] font-bold text-blue-600 flex items-center justify-center gap-0.5 whitespace-nowrap">
                        <span className="text-[8px]">☎</span>
                        <span className="text-[7px] sm:text-[8px]">0750 111 5292</span>
                      </div>
                      <div className="text-[8px] sm:text-[10px] font-bold text-blue-600 flex items-center justify-center gap-0.5 whitespace-nowrap">
                        <span className="text-[8px]">☎</span>
                        <span className="text-[7px] sm:text-[8px]">0770 120 3072</span>
                      </div>
                    </div>
                    
                    <div className="text-[8px] sm:text-[10px] text-red-600 mt-1 font-bold">ناونیشان: پێنجوین - ناوچەی پیشەسازی</div>
                  </div>
                  
                  <div className="hidden sm:flex w-8 h-8 md:w-10 md:h-10 bg-gradient-to-br from-gray-400 to-gray-600 rounded-md flex items-center justify-center shadow-sm flex-shrink-0">
                    <svg viewBox="0 0 100 100" className="w-3/4 h-3/4">
                      <rect x="10" y="30" width="35" height="60" fill="#666" stroke="#333" strokeWidth="2"/>
                      <rect x="55" y="30" width="35" height="60" fill="#666" stroke="#333" strokeWidth="2"/>
                      <rect x="32.5" y="10" width="35" height="60" fill="#777" stroke="#333" strokeWidth="2"/>
                    </svg>
                  </div>
                </div>

                {/* Invoice Details */}
                <div className="flex flex-col sm:flex-row flex-wrap justify-between gap-1 sm:gap-2 mb-2 sm:mb-3 p-1 sm:p-2 bg-gray-50 rounded-md" dir='rtl'>
                  <div className="flex gap-1 sm:gap-2 flex-1 min-w-full sm:min-w-[100px] mb-1 sm:mb-0">
                    <span className="font-bold text-[10px] sm:text-xs whitespace-nowrap">بەرێز:</span>
                    <span className="flex-1 min-w-[60px] sm:min-w-[80px] border-b border-gray-300 text-[10px] sm:text-xs pb-0.5 truncate">{selectedSaleForReceipt.customer_name}</span>
                  </div>
                  <div className="flex gap-1 sm:gap-2 flex-1 min-w-full sm:min-w-[100px] mb-1 sm:mb-0">
                    <span className="font-bold text-[10px] sm:text-xs whitespace-nowrap">بەروار:</span>
                    <span className="flex-1 min-w-[60px] sm:min-w-[80px] border-b border-gray-300 text-[10px] sm:text-xs pb-0.5">{formatDate(selectedSaleForReceipt.date)}</span>
                  </div>
                  {selectedSaleForReceipt.customer_phone && (
                    <div className="flex gap-1 sm:gap-2 flex-1 min-w-full sm:min-w-[100px]">
                      <span className="font-bold text-[10px] sm:text-xs whitespace-nowrap">مۆبایل:</span>
                      <span className="flex-1 min-w-[60px] sm:min-w-[80px] border-b border-gray-300 text-[10px] sm:text-xs pb-0.5 truncate">{selectedSaleForReceipt.customer_phone}</span>
                    </div>
                  )}
                </div>

                <div className="font-bold text-[10px] sm:text-xs mb-1 sm:mb-2 px-1 sm:px-2" dir='rtl'>زنجیرە: {getReceiptSeries(selectedSaleForReceipt.customer_name)}</div>

                {/* Items Table */}
                <div className="overflow-x-auto" dir='rtl'>
                  <table className="w-full border-collapse mb-2 sm:mb-3 min-w-[240px]">
                    <tbody>
                      <tr className="border-b border-black">
                        <td className="p-0.5 sm:p-1 md:p-2 align-top">
                          <span className="bg-white border border-black rounded-full px-1 sm:px-2 py-0.5 sm:py-1 font-bold inline-block min-w-[60px] sm:min-w-[80px] text-center text-[8px] sm:text-[10px]">
                            جۆری بلۆک
                          </span>
                        </td>
                        <td className="p-0.5 sm:p-1 md:p-2 pr-0.5 sm:pr-1 w-3/5 text-[8px] sm:text-[10px] align-top">{selectedSaleForReceipt.product_type}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="p-0.5 sm:p-1 md:p-2 align-top">
                          <span className="bg-white border border-black rounded-full px-1 sm:px-2 py-0.5 sm:py-1 font-bold inline-block min-w-[60px] sm:min-w-[80px] text-center text-[8px] sm:text-[10px]">
                            ژمارەی بلۆک
                          </span>
                        </td>
                        <td className="p-0.5 sm:p-1 md:p-2 pr-0.5 sm:pr-1 w-3/5 text-[8px] sm:text-[10px] align-top">{selectedSaleForReceipt.quantity}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="p-0.5 sm:p-1 md:p-2 align-top">
                          <span className="bg-white border border-black rounded-full px-1 sm:px-2 py-0.5 sm:py-1 font-bold inline-block min-w-[60px] sm:min-w-[80px] text-center text-[8px] sm:text-[10px]">
                            زانیاری شۆفێر
                          </span>
                        </td>
                        <td className="p-0.5 sm:p-1 md:p-2 pr-0.5 sm:pr-1 w-3/5 text-[8px] sm:text-[10px] align-top">
                          {selectedSaleForReceipt.driver_name && (
                            <div>
                              <div className="text-[8px] sm:text-[10px]">{selectedSaleForReceipt.driver_name}</div>
                              {selectedSaleForReceipt.driver_phone && <div className="text-[7px] sm:text-[8px]">📞 {selectedSaleForReceipt.driver_phone}</div>}
                              {selectedSaleForReceipt.car_number && <div className="text-[7px] sm:text-[8px]">🚗 {selectedSaleForReceipt.car_number}</div>}
                            </div>
                          )}
                        </td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="p-0.5 sm:p-1 md:p-2 align-top">
                          <span className="bg-white border border-black rounded-full px-1 sm:px-2 py-0.5 sm:py-1 font-bold inline-block min-w-[60px] sm:min-w-[80px] text-center text-[8px] sm:text-[10px]">
                            نرخ
                          </span>
                        </td>
                        <td className="p-0.5 sm:p-1 md:p-2 pr-0.5 sm:pr-1 w-3/5 text-[8px] sm:text-[10px] align-top">{formatCurrency(selectedSaleForReceipt.price)} د.</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="p-0.5 sm:p-1 md:p-2 align-top">
                          <span className="bg-white border border-black rounded-full px-1 sm:px-2 py-0.5 sm:py-1 font-bold inline-block min-w-[60px] sm:min-w-[80px] text-center text-[8px] sm:text-[10px]">
                            تێبینی
                          </span>
                        </td>
                        <td className="p-0.5 sm:p-1 md:p-2 pr-0.5 sm:pr-1 w-3/5 text-[8px] sm:text-[10px] align-top">{selectedSaleForReceipt.description || '-'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Total Section */}
                <div className="flex flex-col sm:flex-row flex-wrap justify-between items-center gap-1 sm:gap-2 mt-2 sm:mt-3 p-1 sm:p-2 bg-gray-50 rounded-md" dir="rtl">
                  <div className="border border-black rounded-md p-1 sm:p-2 flex-1 min-w-full sm:min-w-[120px] text-center mb-1 sm:mb-0">
                    <div className="text-[10px] sm:text-xs font-bold mb-1 sm:mb-2">کۆی گشتی</div>
                    <div className="border-b border-black mt-0.5 sm:mt-1 pb-0.5 sm:pb-1 text-[8px] sm:text-[10px]">
                      {formatCurrency(selectedSaleForReceipt.total_amount)} دینار
                    </div>
                  </div>
                  <div className="border border-black rounded-md p-1 sm:p-2 flex-1 min-w-full sm:min-w-[120px] text-center">
                    <div className="text-[10px] sm:text-xs font-bold mb-1 sm:mb-2">جۆری پارەدان</div>
                    <div className="border-b border-black mt-0.5 sm:mt-1 pb-0.5 sm:pb-1 text-[8px] sm:text-[10px]">
                      {selectedSaleForReceipt.payment_type === 'واسڵ' ? 'واسڵ کراوە' : 'واسڵ نەکراوە'}
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex flex-col sm:flex-row flex-wrap justify-between gap-1 sm:gap-2 mt-2 sm:mt-3 pt-1 sm:pt-2 border-t border-gray-300" dir='rtl'>
                  <div className="text-center flex-1 min-w-full sm:min-w-[80px] mb-1 sm:mb-0">
                    <div className="text-[8px] sm:text-[10px] text-gray-600 mb-0.5">ئیمزا</div>
                    <div className="text-[8px] sm:text-[10px] font-bold">_________</div>
                  </div>
                  <div className="text-center flex-1 min-w-full sm:min-w-[80px] mb-1 sm:mb-0">
                    <div className="text-[8px] sm:text-[10px] text-gray-600 mb-0.5">هەژار نەیمەوە</div>
                    <div className="text-[7px] sm:text-[8px] font-bold">0750 334 96 35<br/>0770 334 96 96</div>
                  </div>
                  <div className="text-center flex-1 min-w-full sm:min-w-[80px]">
                    <div className="text-[8px] sm:text-[10px] text-gray-600">چاپ ساختەكاری</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex border-t border-gray-200">
              <button
                onClick={() => setShowReceipt(false)}
                className="flex-1 py-1 sm:py-2 text-[10px] sm:text-xs text-gray-600 hover:bg-gray-100 transition-colors"
              >
                داخستن
              </button>
              <button
                onClick={() => handlePrintReceipt(selectedSaleForReceipt)}
                className="flex-1 py-1 sm:py-2 text-[10px] sm:text-xs bg-green-600 text-white hover:bg-green-700 transition-colors border-r border-gray-200"
              >
                چاپ کردن
              </button>
            </div>
          </div>
        </div>
      )}


      {/* 🖼️ Modal for Wasl Image Preview */}
      {showImageModal && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-3xl w-full relative">
            <button
              onClick={() => setShowImageModal(false)}
              className="absolute top-2 right-2 text-gray-500 hover:text-red-500 text-2xl font-bold"
            >
              ✕
            </button>

            <h2 className="text-xl font-bold text-center mb-4 text-gray-700 dark:text-gray-200">
              وێنەی وەسڵ
            </h2>

            {selectedWasl ? (
              <img
                src={selectedWasl}
                alt="Wasl Document"
                className="w-full max-h-[80vh] object-contain rounded-xl border border-gray-200 dark:border-gray-600 shadow-md"
              />
            ) : (
              <p className="text-center text-gray-400">وێنە نییە بۆ پیشاندان</p>
            )}

            <div className="flex justify-center mt-6 space-x-4 space-x-reverse">
              <a
                href={selectedWasl}
                download
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                📥 داگرتن
              </a>
              <button
                onClick={() => window.open(selectedWasl, "_blank")}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                🌐 کردنەوە لە پەڕەیەکی نوێ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Sales Form - Always Visible */}
        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl shadow-2xl border ${darkMode ? 'border-gray-700' : 'border-gray-200'} mb-8`}>
          
          {/* Sales Form */}
          <form onSubmit={handleSubmit} className="p-6">
            <h2 className={`text-2xl font-bold mb-6 ${darkMode ? 'text-white' : 'text-gray-800'} text-center`}>
              {editingSale ? 'دەستکاری کردنی فرۆشتن' : 'زیادکردنی فرۆشتن'}
            </h2>

            {/* Customer and Driver Information Section */}
            <div className={`rounded-2xl p-6 mb-8 border ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
              <h2 className={`text-xl font-bold mb-6 flex items-center ${darkMode ? 'text-white' : 'text-gray-800'}`}>
                <span className={`w-3 h-3 rounded-full ml-3 ${darkMode ? 'bg-green-400' : 'bg-green-500'}`}></span>
                زانیاری کڕیار و شۆفێر
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  
                {/* Customer Name */}
                <div className="space-y-2 customer-suggestions-container">
                  <label className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
                    darkMode ? 'text-gray-200' : 'text-gray-700'
                  }`}>
                    ناوی کڕیار *
                  </label>
                  <div className="relative">
                    <div className={`relative rounded-2xl transition-all duration-300 ${
                      darkMode ? 'bg-gradient-to-br from-gray-800 to-gray-900' : 'bg-gradient-to-br from-white to-gray-50'
                    }`}>
                      <input
                        type="text"
                        name="customer_name"
                        value={formData.customer_name}
                        onChange={handleCustomerNameChange}
                        className={`w-full p-4 rounded-2xl border-2 backdrop-blur-sm transition-all duration-300 ${
                          darkMode 
                            ? 'border-gray-700 bg-gray-800/50 text-white placeholder-gray-400 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-400/20' 
                            : 'border-gray-200 bg-white/80 text-gray-900 placeholder-gray-500 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20'
                        }`}
                        placeholder="ناوی کڕیار بنووسە"
                        required
                      />
                      <div className={`absolute inset-0 rounded-2xl bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none ${
                        darkMode ? 'opacity-20' : 'opacity-10'
                      }`}></div>
                    </div>
                    
                    {/* Customer Suggestions Dropdown */}
                    {showCustomerSuggestions && customerSuggestions.length > 0 && (
                      <div className={`absolute top-full left-0 right-0 z-10 mt-2 rounded-2xl shadow-2xl border-2 backdrop-blur-xl ${
                        darkMode 
                          ? 'bg-gray-800/95 border-gray-600' 
                          : 'bg-white/95 border-gray-200'
                      }`}>
                        {customerSuggestions.map((customer, index) => (
                          <div
                            key={index}
                            onClick={() => handleCustomerSelect(customer)}
                            className={`p-4 cursor-pointer transition-all duration-200 border-b group ${
                              darkMode 
                                ? 'hover:bg-gray-700/80 text-white border-gray-600' 
                                : 'hover:bg-gray-50 text-gray-900 border-gray-100'
                            } ${index === 0 ? 'rounded-t-2xl' : ''} ${
                              index === customerSuggestions.length - 1 ? 'rounded-b-2xl border-b-0' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-medium">{customer}</span>
                              <div className={`opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${
                                darkMode ? 'text-emerald-400' : 'text-emerald-500'
                              }`}>
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Customer Phone */}
                <div className="space-y-2">
                  <label className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
                    darkMode ? 'text-gray-200' : 'text-gray-700'
                  }`}>
                    ژمارەی مۆبایل کڕیار
                  </label>
                  <div className="relative">
                    {!showCustomerPhoneInput ? (
                      <button
                        type="button"
                        onClick={() => {
                          toggleCustomerPhoneInput();
                          setTimeout(() => {
                            const customerPhoneInput = document.getElementById('customer-phone-input');
                            if (customerPhoneInput) {
                              customerPhoneInput.focus();
                            }
                          }, 100);
                        }}
                        className={`w-14 h-14 p-2 rounded-2xl border-2 border-dashed transition-all duration-500 flex items-center justify-center group hover:scale-105 ${
                          darkMode 
                            ? 'border-gray-600 bg-gray-800 text-gray-400 hover:border-emerald-400 hover:text-emerald-400 hover:bg-emerald-900/20' 
                            : 'border-gray-300 bg-white text-gray-500 hover:border-emerald-500 hover:text-emerald-600 hover:bg-emerald-50'
                        }`}
                      >
                        <span className="text-xl font-bold transition-transform duration-300 group-hover:scale-110">+</span>
                      </button>
                    ) : (
                      <div className="relative">
                        <div className={`relative rounded-2xl transition-all duration-300 ${
                          darkMode ? 'bg-gradient-to-br from-gray-800 to-gray-900' : 'bg-gradient-to-br from-white to-gray-50'
                        }`}>
                          <input
                            id="customer-phone-input"
                            type="tel"
                            dir="rtl"
                            value={phoneNumber}
                            onChange={handleCustomerPhoneChange}
                            className={`w-full p-4 rounded-2xl border-2 backdrop-blur-sm transition-all duration-300 pr-14 ${
                              darkMode 
                                ? 'border-emerald-400 bg-gray-800/50 text-white focus:ring-4 focus:ring-emerald-400/20' 
                                : 'border-emerald-500 bg-white/80 text-gray-900 focus:ring-4 focus:ring-emerald-500/20'
                            }`}
                            placeholder='964+'
                          />
                          <button
                            type="button"
                            onClick={toggleCustomerPhoneInput}
                            className={`absolute left-3 top-1/2 transform -translate-y-1/2 p-2 rounded-xl transition-all duration-300 hover:scale-110 ${
                              darkMode 
                                ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-lg' 
                                : 'bg-rose-400 hover:bg-rose-500 text-white shadow-md'
                            }`}
                            title="لابردنی ژمارەی مۆبایل"
                          >
                            <span className="text-sm font-bold">×</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className={`block text-sm font-semibold mb-2 transition-all duration-300 group ${
                    darkMode ? 'text-gray-200' : 'text-gray-700'
                  }`}>
                    جۆری کڕیار *
                  </label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setFormData(prev => ({ 
                          ...prev, 
                          unit: '2'
                        }));
                      }}
                      className={`flex-1 py-4 rounded-2xl font-semibold transition-all duration-500 transform hover:scale-105 group relative overflow-hidden ${
                        formData.unit === '2'
                          ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-2xl ring-4 ring-blue-500/30'
                          : darkMode
                            ? 'bg-gradient-to-br from-gray-700 to-gray-800 text-gray-200 hover:from-gray-600 hover:to-gray-700 shadow-lg hover:shadow-xl'
                            : 'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-700 hover:from-gray-200 hover:to-gray-300 shadow-md hover:shadow-lg'
                      }`}
                    >
                      <div className="relative z-10 flex items-center justify-center space-x-2">
                        <span>موفرەد</span>
                      </div>
                      {formData.unit === '2' && (
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse"></div>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFormData(prev => ({ 
                          ...prev, 
                          unit: '1'
                        }));
                      }}
                      className={`flex-1 py-4 rounded-2xl font-semibold transition-all duration-500 transform hover:scale-105 group relative overflow-hidden ${
                        formData.unit === '1'
                          ? 'bg-gradient-to-br from-blue-500 to-green-600 text-white shadow-2xl ring-4 ring-emerald-500/30'
                          : darkMode
                            ? 'bg-gradient-to-br from-gray-700 to-gray-800 text-gray-200 hover:from-gray-600 hover:to-gray-700 shadow-lg hover:shadow-xl'
                            : 'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-700 hover:from-gray-200 hover:to-gray-300 shadow-md hover:shadow-lg'
                      }`}
                    >
                      <div className="relative z-10 flex items-center justify-center space-x-2">
                        <span>جوملە</span>
                      </div>
                      {formData.unit === '1' && (
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse"></div>
                      )}
                    </button>
                  </div>
                  
                  {/* Selection Indicator */}
                  <div className={`text-xs mt-3 px-3 py-2 rounded-xl text-center transition-all duration-300 ${
                    darkMode 
                      ? formData.unit === '1' ? 'bg-emerald-900/30 text-emerald-400' : 
                        formData.unit === '2' ? 'bg-blue-900/30 text-blue-400' : 'bg-gray-700 text-gray-400'
                      : formData.unit === '1' ? 'bg-emerald-100 text-emerald-700' : 
                        formData.unit === '2' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {formData.unit === '1' ? '✅ کڕیاری جوملە' : 
                    formData.unit === '2' ? '⏳ کڕیاری موفرەد' : 
                    '📝 جۆری کڕیار هەڵبژێرە'}
                  </div>
                </div>

                <div className="space-y-2 driver-name-suggestions-container">
                  <label className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
                    darkMode ? 'text-gray-200' : 'text-gray-700'
                  }`}>
                    ناوی شۆفێر
                  </label>
                  <div className="relative">
                    <div className={`relative rounded-2xl transition-all duration-300 ${
                      darkMode ? 'bg-gradient-to-br from-gray-800 to-gray-900' : 'bg-gradient-to-br from-white to-gray-50'
                    }`}>
                      <input
                        type="text"
                        value={driverName}
                        onChange={handleDriverNameChange}
                        className={`w-full p-4 rounded-2xl border-2 backdrop-blur-sm transition-all duration-300 ${
                          darkMode 
                            ? 'border-gray-700 bg-gray-800/50 text-white placeholder-gray-400 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-400/20' 
                            : 'border-gray-200 bg-white/80 text-gray-900 placeholder-gray-500 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20'
                        }`}
                        placeholder="ناوی شۆفێر"
                      />
                    </div>
                    
                    {/* Driver Name Suggestions Dropdown */}
                    {showDriverNameSuggestions && driverNameSuggestions.length > 0 && (
                      <div className={`absolute top-full left-0 right-0 z-10 mt-2 rounded-2xl shadow-2xl border-2 backdrop-blur-xl ${
                        darkMode 
                          ? 'bg-gray-800/95 border-gray-600' 
                          : 'bg-white/95 border-gray-200'
                      }`}>
                        {driverNameSuggestions.map((name, index) => (
                          <div
                            key={index}
                            onClick={() => handleDriverNameSelect(name)}
                            className={`p-4 cursor-pointer transition-all duration-200 border-b group ${
                              darkMode 
                                ? 'hover:bg-gray-700/80 text-white border-gray-600' 
                                : 'hover:bg-gray-50 text-gray-900 border-gray-100'
                            } ${index === 0 ? 'rounded-t-2xl' : ''} ${
                              index === driverNameSuggestions.length - 1 ? 'rounded-b-2xl border-b-0' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-medium">{name}</span>
                              <div className={`opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${
                                darkMode ? 'text-emerald-400' : 'text-emerald-500'
                              }`}>
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Car Number */}
                <div className="space-y-2">
                  <label className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
                    darkMode ? 'text-gray-200' : 'text-gray-700'
                  }`}>
                    ژمارەی سەیارە
                  </label>
                  <div className="relative car-number-input-container">
                    {!showCarNumberInput ? (
                      <button
                        type="button"
                        data-car-number-button
                        onClick={() => {
                          toggleCarNumberInput();
                          setTimeout(() => {
                            const carNumberInput = document.getElementById('car-number-input');
                            if (carNumberInput) {
                              carNumberInput.focus();
                            }
                          }, 100);
                        }}
                        className={`w-14 h-14 p-2 rounded-2xl border-2 border-dashed transition-all duration-500 flex items-center justify-center group hover:scale-105 ${
                          darkMode 
                            ? 'border-gray-600 bg-gray-800 text-gray-400 hover:border-emerald-400 hover:text-emerald-400 hover:bg-emerald-900/20' 
                            : 'border-gray-300 bg-white text-gray-500 hover:border-emerald-500 hover:text-emerald-600 hover:bg-emerald-50'
                        }`}
                      >
                        <span className="text-xl font-bold transition-transform duration-300 group-hover:scale-110">+</span>
                      </button>
                    ) : (
                      <div className="relative">
                        <div className={`relative rounded-2xl transition-all duration-300 ${
                          darkMode ? 'bg-gradient-to-br from-gray-800 to-gray-900' : 'bg-gradient-to-br from-white to-gray-50'
                        }`}>
                          <input
                            id="car-number-input"
                            type="text"
                            value={carNumber}
                            onChange={handleCarNumberChange}
                            onKeyDown={handleCarNumberKeyDown}
                            className={`w-full p-4 rounded-2xl border-2 backdrop-blur-sm transition-all duration-300 pr-14 ${
                              darkMode 
                                ? 'border-emerald-400 bg-gray-800/50 text-white focus:ring-4 focus:ring-emerald-400/20' 
                                : 'border-emerald-500 bg-white/80 text-gray-900 focus:ring-4 focus:ring-emerald-500/20'
                            }`}
                            placeholder="ژمارەی سەیارە"
                          />
                          <button
                            type="button"
                            onClick={toggleCarNumberInput}
                            className={`absolute left-3 top-1/2 transform -translate-y-1/2 p-2 rounded-xl transition-all duration-300 hover:scale-110 ${
                              darkMode 
                                ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-lg' 
                                : 'bg-rose-400 hover:bg-rose-500 text-white shadow-md'
                            }`}
                            title="لابردنی ژمارەی سەیارە"
                          >
                            <span className="text-sm font-bold">×</span>
                          </button>
                        </div>
                        
                        {/* Enhanced Car Number Suggestions Dropdown */}
                        {showCarNumberSuggestions && carNumberSuggestions.length > 0 && (
                          <div className={`absolute top-full left-0 right-0 z-20 mt-2 rounded-2xl shadow-2xl border-2 max-h-48 overflow-y-auto backdrop-blur-xl ${
                            darkMode 
                              ? 'bg-gray-800/95 border-gray-600' 
                              : 'bg-white/95 border-gray-200'
                          }`}>
                            {carNumberSuggestions.map((number, index) => (
                              <div
                                key={index}
                                onClick={() => handleCarNumberSelect(number)}
                                className={`p-4 cursor-pointer transition-all duration-200 border-b group ${
                                  darkMode 
                                    ? 'hover:bg-gray-700/80 text-white border-gray-600' 
                                    : 'hover:bg-gray-50 text-gray-900 border-gray-100'
                                } ${index === 0 ? 'rounded-t-2xl' : ''} ${
                                  index === carNumberSuggestions.length - 1 ? 'rounded-b-2xl border-b-0' : ''
                                } flex items-center justify-between ${
                                  index === selectedCarSuggestionIndex ? (darkMode ? 'bg-gray-700' : 'bg-gray-100') : ''
                                }`}
                              >
                                <div className="flex items-center space-x-3">
                                  <div className={`w-2 h-2 rounded-full ${
                                    darkMode ? 'bg-emerald-400' : 'bg-emerald-500'
                                  }`}></div>
                                  <span className="font-mono">{number}</span>
                                </div>
                                {carNumberMap[number] && (
                                  <span className={`text-xs px-2 py-1 rounded-full ${
                                    darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'
                                  }`}>
                                    {carNumberMap[number].driver_name}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Driver Phone */}
                <div className="space-y-2">
                  <label className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
                    darkMode ? 'text-gray-200' : 'text-gray-700'
                  }`}>
                    ژمارەی مۆبایلی شۆفێر
                  </label>
                  <div className="relative">
                    {!showDriverPhoneInput ? (
                      <button
                        type="button"
                        onClick={() => {
                          toggleDriverPhoneInput();
                          setTimeout(() => {
                            const driverPhoneInput = document.getElementById('driver-phone-input');
                            if (driverPhoneInput) {
                              driverPhoneInput.focus();
                            }
                          }, 100);
                        }}
                        className={`w-14 h-14 p-2 rounded-2xl border-2 border-dashed transition-all duration-500 flex items-center justify-center group hover:scale-105 ${
                          darkMode 
                            ? 'border-gray-600 bg-gray-800 text-gray-400 hover:border-emerald-400 hover:text-emerald-400 hover:bg-emerald-900/20' 
                            : 'border-gray-300 bg-white text-gray-500 hover:border-emerald-500 hover:text-emerald-600 hover:bg-emerald-50'
                        }`}
                      >
                        <span className="text-xl font-bold transition-transform duration-300 group-hover:scale-110">+</span>
                      </button>
                    ) : (
                      <div className='relative'>
                        <div className={`relative rounded-2xl transition-all duration-300 ${
                          darkMode ? 'bg-gradient-to-br from-gray-800 to-gray-900' : 'bg-gradient-to-br from-white to-gray-50'
                        }`}>
                          <input
                            id="driver-phone-input"
                            type="tel"
                            dir="rtl"
                            value={driverPhone}
                            onChange={handleDriverPhoneChange}
                            className={`w-full p-4 rounded-2xl border-2 backdrop-blur-sm transition-all duration-300 pr-14 ${
                              darkMode 
                                ? 'border-emerald-400 bg-gray-800/50 text-white focus:ring-4 focus:ring-emerald-400/20' 
                                : 'border-emerald-500 bg-white/80 text-gray-900 focus:ring-4 focus:ring-emerald-500/20'
                            }`}
                            placeholder="964+"
                          />
                          <button
                            type="button"
                            onClick={toggleDriverPhoneInput}
                            className={`absolute left-3 top-1/2 transform -translate-y-1/2 p-2 rounded-xl transition-all duration-300 hover:scale-110 ${
                              darkMode 
                                ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-lg' 
                                : 'bg-rose-400 hover:bg-rose-500 text-white shadow-md'
                            }`}
                            title="لابردنی ژمارەی مۆبایل"
                          >
                            <span className="text-sm font-bold">×</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Gift Counter */}
                <div className="space-y-2">
                  <label className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
                    darkMode ? 'text-gray-200' : 'text-gray-700'
                  }`}>
                    دیاری
                  </label>
                  <div className="flex justify-between gap-2 mt-6 select-none">
                    {/* ➖ Button */}
                    <div
                      onClick={() => setGift((prev) => Math.max(prev - 1, 0))}
                      className={`flex-1 py-3 px-6 ${darkMode ? 'bg-gray-800' : 'bg-white'} border ${darkMode ? 'border-gray-700' : 'border-gray-200'} rounded-full font-bold ${darkMode ? 'text-gray-200' : 'text-gray-700'}
                                 cursor-pointer hover:bg-red-500 hover:text-white hover:shadow-md 
                                 active:scale-95 transition-all duration-300 text-center`}
                    >
                      −
                    </div>

                    {/* Display Current Number */}
                    <div
                      className={`${darkMode ? 'text-gray-200' : 'text-gray-700'} ${darkMode ? 'bg-gray-800' : 'bg-white'} flex-1 py-3 px-6 border rounded-full font-extrabold 
                                  ${darkMode ? 'border-gray-700' : 'border-gray-200'} text-center text-xl shadow-inner`}
                    >
                      {gift}
                    </div>

                    {/* ➕ Button */}
                    <div
                      onClick={() => setGift((prev) => prev + 1)}
                      className={`flex-1 py-3 px-6 ${darkMode ? 'bg-gray-800' : 'bg-white'} border ${darkMode ? 'border-gray-700' : 'border-gray-200'} rounded-full font-bold ${darkMode ? 'text-gray-200' : 'text-gray-700'}
                                 cursor-pointer hover:bg-green-500 hover:text-white hover:shadow-md 
                                 active:scale-95 transition-all duration-300 text-center`}
                    >
                      +
                    </div>
                  </div>
                </div>

                {/* Wasl Photo Preview - FIXED */}
               
              </div>
            </div>

            {/* Product Types as Buttons */}
            <div className="mb-6">
              <label className={`block text-md font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-4 text-center`}>
                جۆری کاڵا هەڵبژێرە
                <span className="text-red-500 mr-2">*</span>
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-4 gap-4 md:gap-3">
                {productTypes.map(product => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => handleProductSelect(product.name)}
                    className={`rounded-full p-3 md:w-[130px] md:h-[130px] w-24 h-24 transition duration-200 shadow-md hover:shadow-lg flex flex-col items-center justify-center ${
                      selectedProduct === product.name
                        ? 'bg-gradient-to-br from-green-600 to-blue-600 text-white ring-4 ring-green-500/30'
                        : darkMode
                          ? 'bg-white/30 backdrop-blur-sm border border-gray-300/20 text-gray-200 hover:bg-white/10'
                          : 'bg-gray-100 border border-gray-300 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <div className="w-22 h-22 flex items-center justify-center mb-1">
                      <ProductImage 
                        product={product} 
                        className="w-full h-full object-contain"
                      />
                    </div>
                  
                  </button>
                ))}
              </div>
            </div>

            {/* Sales Inputs - Show only when product is selected */}
            {showSalesInputs && (
              <div className="space-y-6 border-t dark:border-gray-700 pt-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left Column */}
                  <div className="space-y-4">
                    {/* Selected Product Display */}
                    <div className={`p-4 rounded-xl ${darkMode ? 'bg-gradient-to-br from-green-600 to-blue-600' : 'bg-gradient-to-br from-green-500 to-blue-500'} text-white text-center`}>
                      <div className="flex items-center justify-center space-x-3 space-x-reverse">
                        <div className="w-8 h-8 flex items-center justify-center">
                          <ProductImage 
                            product={productTypes.find(prod => prod.name === selectedProduct) || {}} 
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <span className="text-lg font-bold">
                          {selectedProduct}
                        </span>
                      </div>
                    </div>

                    {/* Price Input */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors`}>
                        {formData.unit === '1' ? (
                          <>
                            نرخی هەر مەترێک بۆ  جوملە
                            <span className="text-red-500 mr-2">*</span>
                          </>
                        ) : (
                          "نرخی هەر مەترێک بۆ  موفرەد"
                        )}
                      </label>

                      <div className="relative w-full">
                        {isEditingPrice ? (
                          <input
                            type="text"
                            name="price"
                            value={editedPrice}
                            onChange={(e) => {
                              const value = e.target.value.replace(/[^\d.]/g, '');
                              setEditedPrice(value);
                            }}
                            onBlur={(e) => {
                              const value = e.target.value.replace(/[^\d.]/g, '');
                              if (value) {
                                const formatted = new Intl.NumberFormat('en-US').format(parseFloat(value));
                                setEditedPrice(formatted);
                              }
                            }}
                            className={`w-full p-3 pr-12 text-sm rounded-xl border-2 transition-all duration-300 ${
                              darkMode
                                ? 'border-gray-600 bg-gray-700 text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20'
                                : 'border-gray-300 bg-white text-gray-900 focus:border-green-500 focus:ring-2 focus:ring-green-500/20'
                            }`}
                            placeholder="نرخ نوێ بنووسە"
                            required
                          />
                        ) : (
                          <input
                            type="text"
                            name="price"
                            value={new Intl.NumberFormat('en-US').format(parseFloat(formData.price) || 0)}
                            onChange={(e) => {
                              const value = e.target.value.replace(/[^\d.]/g, '');
                              handlePriceChange({ target: { name: 'price', value } });
                            }}
                            className={`w-full p-3 pr-12 text-sm rounded-xl border-2 transition-all duration-300 ${
                              darkMode
                                ? 'border-gray-600 bg-gray-700 text-white focus:border-green-500 focus:ring-2 focus:ring-green-500/20'
                                : 'border-gray-300 bg-white text-gray-900 focus:border-green-500 focus:ring-2 focus:ring-green-500/20'
                            }`}
                            placeholder="نرخ بنووسە"
                            required
                          />
                        )}

                        {isEditingPrice ? (
                          <button
                            type="button"
                            onClick={() => {
                              const numericValue = editedPrice.replace(/[^\d.]/g, '');
                              
                              if (!numericValue || numericValue.trim() === '') {
                                showAlert('تکایە نرخێک بنووسە', 'warning');
                                return;
                              }

                              const updateData = {};
                              const fieldName = 
                                selectedProduct === "لم" ? "lm" :
                                selectedProduct === "چەو" ? "chaw" :
                                selectedProduct === "بوحس" ? "buhs" :
                                selectedProduct === "جەڕنوت" ? "jarnut" :null;

                              if (fieldName) {
                                updateData[fieldName] = parseFloat(numericValue) || 0;
                                updateData['selectedProduct'] = selectedProduct;
                              }

                              if (!block || !block.id) {
                                showAlert('کێشە هەیە لە داتاکانی بلۆک', 'error');
                                return;
                              }

                              axios
                                .put(`http://127.0.0.1:8000/api/lm/${block.id}`, updateData)
                                .then((res) => {
                                  console.log("Price updated:", res.data);
                                  setFormData({ ...formData, price: numericValue });
                                  setBlock({ ...block, ...updateData });
                                  setIsEditingPrice(false);
                                  showAlert('نرخ بە سەرکەوتوویی نوێکرایەوە', 'success');
                                })
                                .catch((err) => {
                                  console.error("Update error:", err);
                                  if (err.response?.status === 422) {
                                    const errors = err.response.data.errors;
                                    let message = 'هەڵە لە ناردنی داتاکان:\n';
                                    for (let key in errors) {
                                      message += `• ${errors[key].join(', ')}\n`;
                                    }
                                    showAlert(message, 'error');
                                  } else {
                                    showAlert('هەڵە لە نوێکردنەوەی نرخ', 'error');
                                  }
                                });
                            }}
                            className={`absolute left-3 top-1/2 transform -translate-y-1/2 p-2 rounded-lg transition-colors duration-200 text-sm ${
                              darkMode
                                ? 'bg-green-600 hover:bg-green-500 text-white'
                                : 'bg-green-500 hover:bg-green-600 text-white'
                            }`}
                            title="پاشەکەوتکردنی نرخ"
                          >
                            💾
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (!block || !block.id) {
                                showAlert('کێشە هەیە لە داتاکان' , 'error');
                                return;
                              }
                              setEditedPrice(formData.price);
                              setIsEditingPrice(true);
                            }}
                            className={`absolute left-3 top-1/2 transform -translate-y-1/2 p-2 rounded-lg transition-colors duration-200 text-sm ${
                              darkMode
                                ? 'bg-gray-600 hover:bg-gray-500 text-white'
                                : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                            }`}
                            title="دەستکاری کردنی نرخ"
                          >
                            ✏️
                          </button>
                        )}

                        {/* Currency Label */}
                        <span
                          className={`absolute right-3 top-1/2 transform -translate-y-1/2 text-sm font-bold ${
                            darkMode ? 'text-gray-400' : 'text-gray-500'
                          }`}
                        >
                          د.
                        </span>
                      </div>
                    </div>

                    {/* Quantity Input */}
               

               <div className="group">
  <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors`}>
  
  بڕی فرۆشتن بە مەتر
    <span className="text-red-500 mr-2">*</span>
  </label>

  {/* Quantity Buttons Grid */}
  <div className="mb-4">
    <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2 mb-3">
      {[0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25].map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => setFormData(prev => ({ ...prev, quantity: value.toString() }))}
          className={`py-2 px-1 text-xs font-medium rounded-lg transition-all duration-200 transform hover:scale-105 active:scale-95 ${
            parseFloat(formData.quantity) === value
              ? 'bg-green-500 text-white shadow-lg ring-2 ring-green-300'
              : darkMode
                ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          {value}
        </button>
      ))}
    </div>
    
    {/* Quick Action Buttons */}
    <div className="flex gap-2 mb-3">
      <button
        type="button"
        onClick={() => setFormData(prev => ({ 
          ...prev, 
          quantity: (parseFloat(prev.quantity) || 0) + 1 
        }))}
        className="flex-1 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors font-medium"
      >
        +1
      </button>
      <button
        type="button"
        onClick={() => setFormData(prev => ({ 
          ...prev, 
          quantity: Math.max(0, (parseFloat(prev.quantity) || 0) - 1) 
        }))}
        className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors font-medium"
      >
        -1
      </button>
      <button
        type="button"
        onClick={() => setFormData(prev => ({ ...prev, quantity: '' }))}
        className="flex-1 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors font-medium"
      >
        پاککردنەوە
      </button>
    </div>
  </div>

  {/* Quantity Input */}
  <div className="relative">
    <input
      type="number"
      name="quantity"
      value={formData.quantity}
      onChange={handleInputChange}
      className={`w-full p-3 text-sm rounded-xl border-2 ${
        darkMode 
          ? 'border-gray-600 bg-gray-700 text-white' 
          : 'border-gray-300 bg-white text-gray-900'
      } focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-300`}
      placeholder="بڕی تایبەت بنووسە"
      min="0"
      step="0.01"
      required
    />
    <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
      <span className={`text-sm font-bold ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
        بڕ
      </span>
    </div>
  </div>

  {/* Selected Quantity Display */}
  {formData.quantity && (
    <div className={`mt-2 p-2 rounded-lg text-center ${
      darkMode ? 'bg-green-900/30 text-green-300' : 'bg-green-100 text-green-700'
    }`}>
      <span className="text-sm font-medium">
        بڕی هەڵبژێردراو: <strong>{formData.quantity}</strong> : مەتر
      </span>
    </div>
  )}
</div>
                    {/* Payment Type */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors`}>
                        جۆری پارەدان
                      </label>
                      <div className="flex gap-4">
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, payment_type: 'واسڵ' }))}
                          className={`flex-1 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 ${
                            formData.payment_type === 'واسڵ'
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
                          onClick={() => setFormData(prev => ({ ...prev, payment_type: 'قەرز' }))}
                          className={`flex-1 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 ${
                            formData.payment_type === 'قەرز'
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
                  </div>

                  {/* Right Column */}
                  <div className="space-y-4">
                    {/* Date */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors`}>
                        بەروار
                        <span className="text-red-500 mr-2">*</span>
                      </label>
                      <input
                        type="date"
                        name="date"
                        value={formData.date}
                        onChange={handleInputChange}
                        required
                        className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-300 cursor-pointer`}
                      />
                    </div>

                    {/* Description */}
                    <div className="group">
                      <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2 group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors`}>
                        تێبینی
                      </label>
                      <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        rows="2"
                        className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-300 resize-none`}
                        placeholder="وەسفی فرۆشتن بنووسە..."
                      />
                    </div>

                    {/* Total Amount Display */}
                    <div className={`p-4 rounded-xl ${darkMode ? 'bg-yellow-900/20 border border-yellow-700' : 'bg-yellow-50 border border-yellow-200'}`}>
                      <div className="text-center">
                        <div className="text-xs font-semibold text-yellow-700 dark:text-yellow-300 mb-1 flex items-center justify-center gap-2">
                          <span>💰</span>
                          کۆی گشتی
                        </div>
                        <div className="text-xl lg:text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                          {formatCurrency(formData.total_amount)} دینار
                        </div>
                      </div>
                    </div>
                  </div>
                </div>


               
{(formData.wasl && formData.wasl !== 'receipts_manualm/default.png') || capturedImage ? (
  <div className="col-span-3 space-y-2">
    <label
      className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
        darkMode ? 'text-gray-200' : 'text-gray-700'
      }`}
    >
      وێنەی واسڵی دەستی
    </label>

    <div
      className={`border-2 rounded-xl p-4 ${
        formData.wasl
          ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
          : 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20'
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <span
          className={`text-sm font-medium ${
            formData.wasl
              ? 'text-green-700 dark:text-green-300'
              : 'text-yellow-700 dark:text-yellow-300'
          }`}
        >
          {formData.wasl ? '✅ وێنەی واسڵ پاشەکەوتکراوە' : '📸 وێنەی واسڵ گیراوە'}
        </span>

        <div className="flex items-center space-x-2 space-x-reverse">
          {capturedImage && !formData.wasl && (
            <button
              type="button"
              onClick={savePhoto}
              className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors text-sm flex items-center gap-1"
            >
              <span>💾</span>
              پاشەکەوت
            </button>
          )}
          <button
            type="button"
            onClick={removeWaslPhoto}
            className="p-1 text-red-500 hover:text-red-700 transition-colors"
            title="سڕینەوەی وێنە"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      </div>

      <img
        src={
          !editingSale
            ? formData.wasl instanceof File
              ? URL.createObjectURL(formData.wasl)
              : capturedImage || '/receipts_manualm/default.png'
            : formData.wasl instanceof File
            ? URL.createObjectURL(formData.wasl)
            : typeof formData.wasl === 'string' &&
              formData.wasl !== 'receipts_manualm/default.png'
            ? `http://127.0.0.1:8000/${formData.wasl.replace(/^\/+/, '')}`
            : capturedImage || '/receipts_manualm/default.png'
        }
        alt="Wasl Document"
        className="w-full h-40 object-contain rounded-xl border shadow-md"
      />

      {capturedImage && !formData.wasl && (
        <div className="mt-2 flex justify-center space-x-2">
          <button
            type="button"
            onClick={retakePhoto}
            className="px-3 py-1 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-colors text-sm flex items-center gap-1"
          >
            <span>🔄</span>
            وێنەیەکی تر
          </button>
        </div>
      )}
    </div>
  </div>
) : null}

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

                  {/* UPDATED: وەسڵی دەستی Button with Camera */}
                  <button
                    type="button"
                    onClick={handleWasliDasti}
                    disabled={loading || isCapturingPhoto}
                    className={`px-8 py-3 mx-3 rounded-full font-semibold text-sm transition-all duration-300 transform hover:scale-105 shadow-lg ${
                      darkMode 
                        ? 'bg-red-500 border border-red-300/20 text-gray-100 hover:bg-red-600' 
                        : 'bg-red-500 border border-red-300 text-gray-100 hover:bg-red-600'
                    } ${(loading || isCapturingPhoto) ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {isCapturingPhoto ? '📷 کامێرا کراوەتەوە...' : '📷 وەسڵی دەستی'}
                  </button>

                  {/* UPDATED: Save and Print Button */}
                  <button
                    type="button"
                    onClick={handleSaveAndPrint}
                    disabled={loading || !formData.product_type || !formData.customer_name?.trim()}
                    className={`px-8 py-3 rounded-full font-semibold text-sm transition-all duration-300 transform hover:scale-105 shadow-lg ${
                      darkMode 
                        ? 'bg-purple-600 hover:bg-purple-700 text-white' 
                        : 'bg-purple-500 hover:bg-purple-600 text-white'
                    } ${(loading || !formData.product_type || !formData.customer_name?.trim()) ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {loading ? 'لە پەروەردەکردنە...' : '🧾 پاشەکەوت و چاپی رسیت'}
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`px-8 py-3 rounded-full font-semibold text-sm text-white bg-gradient-to-br from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 transition-all duration-300 transform hover:scale-105 shadow-lg ${
                      loading ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    {loading ? 'لە پەروەردەکردنە...' : (editingSale ? 'نوێکردنەوەی فرۆشتن' : 'زیادکردنی فرۆشتن')}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Sales List Section */}
        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl shadow-2xl border ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          
          {/* Sales List Header */}
          <div className="p-6 border-b dark:border-gray-700">
            <div className="flex flex-col sm:flex-row items-center justify-between mb-6 gap-4">
              <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-800'} flex items-center space-x-3 space-x-reverse`}>
                <span>💰</span>
                <span>لیستی فرۆشتنەکان</span>
                {isLoadingMore && (
                  <span className="text-sm text-green-500 animate-pulse">(بارکردنی زیاتر...)</span>
                )}
              </h3>
              <div className={`px-4 py-2 rounded-xl ${darkMode ? 'bg-green-900/50 text-green-300' : 'bg-green-100 text-green-700'} font-medium`}>
                {safeSales.length} فرۆشتن
                {hasMore && !isLoadingMore && (
                  <span className="text-xs block mt-1">📚 زیاتر هەیە...</span>
                )}
              </div>
            </div>

            {/* Filter Section */}
            <div className={`rounded-xl`}>
              <div className="flex flex-col sm:flex-row items-center sm:items-center justify-between mb-4 gap-2">
                <button
                  onClick={resetSalesFilters}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
                    darkMode 
                      ? 'bg-gray-600 text-gray-200 hover:bg-gray-500' 
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  پاکردنەوەی فلتەر
                </button>
              </div>
              
              {/* Filter Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Date Filter */}
                <div className="group">
                  <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2`}>
                    بەروار
                  </label>
                  <input
                    type="date"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-800 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-300`}
                  />
                </div>

                {/* Customer Filter */}
          

                {/* Driver Name and Car Number Filter */}
       

                {/* Payment Type Filter */}
                <div className="group">
                  <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2`}>
                    💰 جۆری پارەدان
                  </label>
                  <select
                    value={filterPaymentType}
                    onChange={(e) => setFilterPaymentType(e.target.value)}
                    className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-800 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-300`}
                  >
                    <option value="">هەموو جۆرەکان</option>
                    <option value="واسڵ">واسڵ کراوە</option>
                    <option value="قەرز">واسڵ نەکراوە</option>
                  </select>
                </div>
              </div>

                       <div className="group">
                  <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2`}>
                    گەڕان بە شۆفێر یان ژمارەی سەیارە
                  </label>
                  <input
                    type="text"
                    value={filterDriverOrCar}
                    onChange={(e) => setFilterDriverOrCar(e.target.value)}
                    className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-800 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-300`}
                    placeholder="ناوی شۆفێر یان ژمارەی سەیارە بنووسە"
                  />
                </div>

                    <div className="group">
                  <label className={`block text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'} mb-2`}>
                    ناوی کڕیار
                  </label>
                  <input
                    type="text"
                    value={filterCustomer}
                    onChange={(e) => setFilterCustomer(e.target.value)}
                    className={`w-full p-3 text-sm rounded-xl border-2 ${darkMode ? 'border-gray-600 bg-gray-800 text-white' : 'border-gray-300 bg-white text-gray-900'} focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all duration-300`}
                    placeholder="ناوی کڕیار بنووسە"
                  />
                </div>

              {/* Active Filters Display */}
              {(filterDate || filterCustomer || filterDriverOrCar || filterPaymentType) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {filterDate && (
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs ${
                      darkMode ? 'bg-blue-900/50 text-blue-300' : 'bg-blue-100 text-blue-700'
                    }`}>
                      بەروار: {filterDate}
                      <button 
                        onClick={() => setFilterDate('')}
                        className="mr-2 hover:text-red-500 transition-colors"
                      >
                        ×
                      </button>
                    </span>
                  )}
                  {filterCustomer && (
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs ${
                      darkMode ? 'bg-green-900/50 text-green-300' : 'bg-green-100 text-green-700'
                    }`}>
                      کڕیار: {filterCustomer}
                      <button 
                        onClick={() => setFilterCustomer('')}
                        className="mr-2 hover:text-red-500 transition-colors"
                      >
                        ×
                      </button>
                    </span>
                  )}
                  {filterDriverOrCar && (
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs ${
                      darkMode ? 'bg-purple-900/50 text-purple-300' : 'bg-purple-100 text-purple-700'
                    }`}>
                      شۆفێر/سەیارە: {filterDriverOrCar}
                      <button 
                        onClick={() => setFilterDriverOrCar('')}
                        className="mr-2 hover:text-red-500 transition-colors"
                      >
                        ×
                      </button>
                    </span>
                  )}
                  {filterPaymentType && (
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs ${
                      darkMode ? 'bg-yellow-900/50 text-yellow-300' : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      پارەدان: {filterPaymentType}
                      <button 
                        onClick={() => setFilterPaymentType('')}
                        className="mr-2 hover:text-red-500 transition-colors"
                      >
                        ×
                      </button>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
          
          {/* Sales Table with Auto Load */}
          {isLoadingSales ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
            </div>
          ) : (
            <div 
              ref={tableContainerRef}
              className="overflow-x-auto dark:border-gray-700 max-h-[600px] overflow-y-auto"
            >
              <table className="w-full">
                <thead className="sticky top-0 z-10">
                  <tr className={`${darkMode ? 'bg-gray-700' : 'bg-gray-50'} ${darkMode ? 'text-gray-100' : 'text-gray-900'} border-b dark:border-gray-600`}>
                    <th className="p-4 text-right text-sm font-bold">جۆری کاڵا</th>
                    <th className="px-6 text-right text-sm font-bold">کڕیار</th>
                    <th className="p-4 text-right text-sm font-bold">جۆری پارەدان</th>
                    <th className="p-4 text-right text-sm font-bold">شۆفێر</th>
                    <th className="px-6 text-right text-sm font-bold">بڕ</th>
                    <th className="p-4 text-right text-sm font-bold">نرخ</th>
                    <th className="p-4 text-right text-sm font-bold">کۆی گشتی</th>
                    <th className="p-4 text-right text-sm font-bold hidden lg:table-cell">بەروار</th>
                    <th className="p-4 text-right text-sm font-bold  lg:table-cell">زنجیرە</th>
                    <th className="px-6 text-right text-sm font-bold">کردارەکان</th>
                  </tr>
                </thead>
                <tbody>
                  {currentSales.map(sale => (
                    <tr key={sale.id} className={`border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-300`}>
                      {/* Product Type Column */}
                      <td className="p-4">
                        <div className="min-w-[120px]">
                          <p className={`text-sm font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                            {sale.product_type}
                          </p>
                          
                          <p className={`text-xs sm:hidden mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            {formatDate(sale.date)}
                          </p>

                          <p className={`text-xs mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'} line-clamp-2`}>
                            {sale.description}
                          </p>
                        </div>
                      </td>

                      {/* Customer Name Column */}
                      <td className="px-6">
                        <span className={`text-sm font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                          {sale.customer_name || '-'}
                        </span>
                        {sale.customer_phone && (
                          <p className={`text-xs my-2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            {sale.customer_phone}
                          </p>
                        )}

                        {sale.unit && (
                          <p
                            className={`text-xs font-semibold px-2 p-1 rounded-lg inline-block ${
                              sale.unit === '2'
                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                : 'bg-green-100 text-blue-700 dark:bg-green-900/30 dark:text-green-300'
                            }`}
                          >
                            {sale.unit === '2' ? 'موفرەد' : 'جوملە'}
                          </p>
                        )}
                      </td>

                      {/* Payment Type Column */}
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center px-6 py-1 rounded-full text-xs font-bold ${
                            sale.payment_type === 'واسڵ'
                              ? darkMode
                                ? 'bg-green-900 text-green-200'
                                : 'bg-green-100 text-green-800'
                              : darkMode
                                ? 'bg-red-900 text-red-200'
                                : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {sale.payment_type === 'قەرز' ? 'واسڵ نەکراوە' : 'واسڵ کراوە'}
                        </span>
                      </td>

                      {/* Driver Column */}
                      <td className="p-4 lg:table-cell">
                        <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                          {sale.driver_name || '-'}
                        </span>
                        {sale.driver_phone && (
                          <p className={`text-xs my-2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            {sale.driver_phone}
                          </p>
                        )}
                        {sale.car_number && (
                          <p className={`text-xs my-2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            {sale.car_number}
                          </p>
                        )}
                      </td>

                      {/* Quantity Column */}
                      <td className="px-6">
                        <div className="flex flex-col">
                          <span className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                            {sale.quantity || '-'}
                          </span>
                        </div>
                      </td>

                      {/* Price Column */}
                      <td className="p-4">
                        <span
                          className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}
                        >
                          {formatCurrency(sale.price)} د.
                        </span>
                      </td>

                      {/* Total Amount Column */}
                      <td className="p-4">
                        <span
                          className={`text-sm font-bold ${darkMode ? 'text-yellow-400' : 'text-yellow-600'}`}
                        >
                          {formatCurrency(sale.total_amount)} د.
                        </span>
                      </td>

                      {/* Date Column - Hidden on mobile and medium screens */}
                      <td className="p-4 hidden lg:table-cell">
                        <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                          {formatDate(sale.date)}
                        </span>
                      </td>

                      {/* Receipt Series Column */}
                      <td className="p-4  lg:table-cell">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${
                          darkMode ? 'bg-purple-900/50 text-purple-300' : 'bg-purple-100 text-purple-700'
                        }`}>
                          {getReceiptSeries(sale.customer_name)}
                        </span>
                      </td>

                      {/* Actions Column */}
                      <td className="p-4">
                        <div className="flex flex-wrap gap-2 md:gap-3 justify-end">
                          {/* Receipt/Wasl Button */}
                          <button
                            onClick={() => {
                              if (sale.wasl && sale.wasl !== 'receipts_manualm/default.png') {
                                handleShowWaslImage(sale.wasl);
                              } else {
                                handlePrintReceipt(sale);
                              }
                            }}
                            className={`p-2 rounded-lg transition-all duration-300 transform hover:scale-110 active:scale-95 ${
                              darkMode 
                                ? 'bg-green-900/50 text-green-300 hover:bg-green-800' 
                                : 'bg-green-100 text-green-600 hover:bg-green-200'
                            }`}
                            title={sale.wasl && sale.wasl !== 'receipts_manualm/default.png' ? 'بینینی وەسڵ' : 'رسیت'}
                          >
                            {sale.wasl && sale.wasl !== 'receipts_manualm/default.png' ? (
                              <span className="text-base">🖼️</span>
                            ) : (
                              <span className="text-base">🧾</span>
                            )}
                          </button>

                          {/* Edit Button */}
                          <button
                            onClick={() => handleEdit(sale)}
                            className={`p-2 rounded-lg transition-all duration-300 transform hover:scale-110 active:scale-95 ${
                              darkMode 
                                ? 'bg-blue-900/50 text-blue-300 hover:bg-blue-800' 
                                : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                            }`}
                            title="دەستکاری"
                          >
                            <span className="text-base">✏️</span>
                          </button>
                          
                          {/* Delete Button */}
                          <button
                            onClick={() => deleteSale(sale.id)}
                            className={`p-2 rounded-lg transition-all duration-300 transform hover:scale-110 active:scale-95 ${
                              darkMode 
                                ? 'bg-red-900/50 text-red-300 hover:bg-red-800' 
                                : 'bg-red-100 text-red-600 hover:bg-red-200'
                            }`}
                            title="سڕینەوە"
                          >
                            <span className="text-base">🗑️</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  
                  {/* Loading More Indicator */}
                  {isLoadingMore && (
                    <tr>
                      <td colSpan="10" className="p-4 text-center">
                        <div className="flex items-center justify-center space-x-3 space-x-reverse">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
                          <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                            بارکردنی فرۆشتنەکانی تر...
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}

                  {/* End of Data Indicator */}
                  {!hasMore && safeSales.length > 0 && (
                    <tr>
                      <td colSpan="10" className="p-6 text-center">
                        <div className={`py-4 rounded-xl ${darkMode ? 'bg-blue-900/20' : 'bg-blue-50'} border ${darkMode ? 'border-blue-700' : 'border-blue-200'}`}>
                          <span className={`text-sm ${darkMode ? 'text-blue-300' : 'text-blue-600'}`}>
                            🎉 هەموو فرۆشتنەکان بارکران!
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}

                  {/* No Data Indicator */}
                  {safeSales.length === 0 && !isLoadingSales && (
                    <tr>
                      <td colSpan="10" className="p-8 text-center">
                        <div className={`py-8 rounded-xl ${darkMode ? 'bg-gray-700' : 'bg-gray-100'} border ${darkMode ? 'border-gray-600' : 'border-gray-300'}`}>
                          <span className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                            📝 هیچ فرۆشتنێک بوونی نییە
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Auto Load More Trigger */}
              <div ref={observerRef} className="h-10 flex items-center justify-center">
                {isLoadingMore && (
                  <div className="py-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SERVER-SIDE PAGINATION: Pagination Controls */}
          {totalPages > 1 && (
            <div className="p-6 border-t dark:border-gray-700">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Page Info */}
                <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  نیشاندانی {safeSales.length} لە {totalItems} فرۆشتن
                </div>

                {/* Pagination Controls */}
                <div className="flex items-center space-x-2 space-x-reverse">
                  {/* First Page */}
                  <button
                    onClick={() => handlePageChange(1)}
                    disabled={currentPage === 1}
                    className={`p-2 rounded-lg transition-all duration-300 ${
                      currentPage === 1
                        ? 'opacity-50 cursor-not-allowed'
                        : darkMode
                          ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    ⏮️
                  </button>

                  {/* Previous Page */}
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className={`p-2 rounded-lg transition-all duration-300 ${
                      currentPage === 1
                        ? 'opacity-50 cursor-not-allowed'
                        : darkMode
                          ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    ◀️
                  </button>

                  {/* Page Numbers */}
                  {generatePageNumbers().map(page => (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      className={`px-3 py-1 rounded-lg transition-all duration-300 ${
                        page === currentPage
                          ? darkMode
                            ? 'bg-green-600 text-white'
                            : 'bg-green-500 text-white'
                          : darkMode
                            ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {page}
                    </button>
                  ))}

                  {/* Next Page */}
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className={`p-2 rounded-lg transition-all duration-300 ${
                      currentPage === totalPages
                        ? 'opacity-50 cursor-not-allowed'
                        : darkMode
                          ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    ▶️
                  </button>

                  {/* Last Page */}
                  <button
                    onClick={() => handlePageChange(totalPages)}
                    disabled={currentPage === totalPages}
                    className={`p-2 rounded-lg transition-all duration-300 ${
                      currentPage === totalPages
                        ? 'opacity-50 cursor-not-allowed'
                        : darkMode
                          ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    ⏭️
                  </button>
                </div>

                {/* Items Per Page Selector */}
                <div className="flex items-center space-x-2 space-x-reverse">
                  <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                    فرۆشتن لە هەر پەڕەیەک:
                  </span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => setItemsPerPage(Number(e.target.value))}
                    className={`p-2 rounded-lg border ${
                      darkMode
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                    }`}
                  >
                    <option value="10">10</option>
                    <option value="25">25</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
        
      </div>
    </div>
  );
};

export default SalesFormLM;