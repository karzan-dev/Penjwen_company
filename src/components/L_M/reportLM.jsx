import React, { useState, useEffect } from 'react';
import axios from 'axios';

const ReportLM = () => {
    const [todayData, setTodayData] = useState({
        expenses: 0,
        sales: 0,
        settled: 0,
        unsettled: 0,
        profit: 0,
        profitWithoutSalaries: 0,
        giftExpenses: 0,
        totalGift: 0,
        settledExpenses: 0,
        unsettledExpenses: 0,
        giftFromSales: 0,
        totalExpensesIncludingGift: 0,
        salary: 0
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTable, setActiveTable] = useState(null);
    const [tableData, setTableData] = useState([]);
    const [tableLoading, setTableLoading] = useState(false);
    const [darkMode, setDarkMode] = useState(() => {
      const savedMode = localStorage.getItem("darkMode");
      return savedMode === "true";
    });
    const [productStats, setProductStats] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [exportLoading, setExportLoading] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [previousDayData, setPreviousDayData] = useState(null);
    
    // فیلتەرەکان
    const [dateRange, setDateRange] = useState({
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0]
    });
    const [productTypeFilter, setProductTypeFilter] = useState('ھەموو');
    const [paymentTypeFilter, setPaymentTypeFilter] = useState('ھەموو');
    const [customerFilter, setCustomerFilter] = useState('');
    const [driverFilter, setDriverFilter] = useState('');
    const [carNumberFilter, setCarNumberFilter] = useState('');
    const [customerNameFilter, setCustomerNameFilter] = useState('');
    const [amountRange, setAmountRange] = useState({ min: '', max: '' });
    const [customerTypeFilter, setCustomerTypeFilter] = useState('ھەموو');
   
    const [availableProductTypes, setAvailableProductTypes] = useState([]);
    const [availableCarNumbers, setAvailableCarNumbers] = useState([]);
    const [availableCustomerNames, setAvailableCustomerNames] = useState([]);

    // Expense specific states
    const [expenseStats, setExpenseStats] = useState({
        highestExpense: { category: '', amount: 0 },
        lowestExpense: { category: '', amount: 0 },
        expenseCounts: [],
        totalExpenses: 0
    });
    const [expensePaymentFilter, setExpensePaymentFilter] = useState('ھەموو');
    const [expenseCategoryFilter, setExpenseCategoryFilter] = useState('ھەموو');
    const [availableExpenseCategories, setAvailableExpenseCategories] = useState([]);

    // Sales specific states
    const [salesStats, setSalesStats] = useState({
        highestSale: { customer_name: '', amount: 0 },
        lowestSale: { customer_name: '', amount: 0 },
        totalSales: 0,
        salesCounts: [],
        customerTypes: { individual: 0, company: 0 }
    });

    // Salary specific states
    const [salaryData, setSalaryData] = useState({
        totalSalaries: 0,
        paidSalaries: 0,
        unpaidSalaries: 0,
        averageSalary: 0,
        salaryExpenses: 0,
        totalEmployees: 0,
        nextSalaryDate: ''
    });
    const [salaryRecords, setSalaryRecords] = useState([]);
    const [salaryFilter, setSalaryFilter] = useState({
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        status: 'ھەموو'
    });

    const API_BASE_URL = 'http://localhost:8000/api';
    const [viewingImage, setViewingImage] = useState(null);

    // Helper function to safely format numbers
    const formatNumber = (value) => {
        if (value === undefined || value === null || isNaN(value)) return '0';
        return parseFloat(value).toLocaleString();
    };

    // تەواوکردنی useEffect بۆ فیلتەری بەروار
    useEffect(() => {
        fetchTodayData();
        fetchPreviousDayData();
        fetchProductTypes();
        fetchCarNumbers();
        fetchCustomerNames();
        fetchExpenseCategories();
    }, [dateRange]);

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add("dark");
            localStorage.setItem("darkMode", "true");
        } else {
            document.documentElement.classList.remove("dark");
            localStorage.setItem("darkMode", "false");
        }
    }, [darkMode]);

    // کۆکردنەوەی جۆرەکانی کاڵا
    const fetchProductTypes = async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/saleslm`);
            const salesData = response.data?.data || [];
            const types = [...new Set(salesData.map(sale => sale.product_type).filter(Boolean))];
            setAvailableProductTypes(types);
        } catch (err) {
            console.error('Error fetching product types:', err);
        }
    };

    // کۆکردنەوەی جۆرەکانی مەسرەف
    const fetchExpenseCategories = async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/expenseslm`);
            const expensesData = response.data?.data || [];
            const categories = [...new Set(expensesData.map(expense => expense.category).filter(Boolean))];
            setAvailableExpenseCategories(categories);
        } catch (err) {
            console.error('Error fetching expense categories:', err);
        }
    };

    // کۆکردنەوەی ژمارەی سەیارەکان
    const fetchCarNumbers = async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/saleslm`);
            const salesData = response.data?.data || [];
            const carNumbers = [...new Set(salesData.map(sale => sale.car_number).filter(Boolean))];
            setAvailableCarNumbers(carNumbers);
        } catch (err) {
            console.error('Error fetching car numbers:', err);
        }
    };

    // کۆکردنەوەی ناوی کڕیاران
    const fetchCustomerNames = async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/saleslm`);
            const salesData = response.data?.data || [];
            const customerNames = [...new Set(salesData.map(sale => sale.customer_name).filter(Boolean))];
            setAvailableCustomerNames(customerNames);
        } catch (err) {
            console.error('Error fetching customer names:', err);
        }
    };

    // فەنکشنی بۆ هێنانی داتاکانی مووچە (نوێکراو بۆ فیلتەری بەروار)
    const fetchSalaryData = async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/salary_statistics`);
            const allSalaryData = response.data?.data || [];
            
            // فیلتەری بەروار بۆ مووچەکان
            const filteredSalaries = filterDataByDateRange(allSalaryData);
            
            setSalaryRecords(filteredSalaries);
            
            // کۆکردنی salary
            const totalSalaries = filteredSalaries.reduce(
                (sum, salary) => sum + (parseFloat(salary.salary) || 0), 
                0
            );

            const paidSalaries = filteredSalaries
                .filter(salary => salary.salary_received == 1)
                .reduce((sum, salary) => sum + (parseFloat(salary.salary) || 0), 0);

            const unpaidSalaries = totalSalaries - paidSalaries;
            const averageSalary = filteredSalaries.length > 0 
                ? totalSalaries / filteredSalaries.length 
                : 0;

            const totalEmployees = filteredSalaries.length;

            const today = new Date();
            const nextSalaryDate = new Date(today.getFullYear(), today.getMonth() + 1, 1);

            setSalaryData({
                totalSalaries,
                paidSalaries,
                unpaidSalaries,
                averageSalary,
                salaryExpenses: paidSalaries,
                totalEmployees,
                nextSalaryDate: nextSalaryDate.toLocaleDateString('ar-IQ')
            });

        } catch (err) {
            console.error('Error fetching salary data:', err);
        }
    };

    const getImageUrl = (filename) => {
        if (!filename) return null;
        return `http://127.0.0.1:8000/image/${filename}`;
    };

    const handleViewImage = (receiptFilename) => {
        if (!receiptFilename) {
            return;
        }
        
        const imageUrl = getImageUrl(receiptFilename);
        
        if (imageUrl) {
            setViewingImage(imageUrl);
        }
    };

    // بەدەستھێنانی داتاکانی ڕۆژی پێشوو
    const getYesterdayDate = () => {
        const yesterday = new Date(dateRange.startDate);
        yesterday.setDate(yesterday.getDate() - 1);
        return yesterday.toISOString().split('T')[0];
    };

    const fetchPreviousDayData = async () => {
        try {
            const yesterday = getYesterdayDate();
            
            const [expensesResponse, salesResponse, salaryResponse] = await Promise.all([
                axios.get(`${API_BASE_URL}/expenseslm`),
                axios.get(`${API_BASE_URL}/saleslm`),
                axios.get(`${API_BASE_URL}/salary_statisticslm`)
            ]);

            const expensesData = expensesResponse.data?.data || [];
            const salesData = salesResponse.data?.data || [];
            const salaryData = salaryResponse.data?.data || [];

            const yesterdayExpenses = expensesData.filter(expense => expense.date === yesterday);
            const yesterdaySales = salesData.filter(sale => sale.date === yesterday);
            const yesterdaySalary = salaryData.filter(salary => salary.created_at?.split('T')[0] === yesterday);

            const yesterdaySalesTotal = yesterdaySales
                .reduce((sum, sale) => sum + (parseFloat(sale.total_amount) / 2 || 0), 0);

            const yesterdayExpensesTotal = yesterdayExpenses
                .reduce((sum, expense) => {
                    const amount = parseFloat(expense.amount) || 0;
                    const giftAmount = parseFloat(expense.gift || 0) || 0;
                    return sum + amount + giftAmount;
                }, 0);

            const yesterdaySalaryTotal = yesterdaySalary
                .reduce((sum, salary) => {
                    const amount = parseFloat(salary.salary) || 0;
                    return sum + amount;
                }, 0);

            const yesterdayGiftTotal = yesterdaySales
                .reduce((sum, sale) => sum + (parseFloat(sale.gift || 0) || 0), 0) +
                yesterdayExpenses
                .reduce((sum, expense) => sum + (parseFloat(expense.gift || 0) || 0), 0);

            setPreviousDayData({
                sales: yesterdaySalesTotal,
                expenses: yesterdayExpensesTotal,
                salary: yesterdaySalaryTotal,
                profit: yesterdaySalesTotal - yesterdayExpensesTotal - yesterdaySalaryTotal,
                gift: yesterdayGiftTotal
            });

        } catch (err) {
            console.error('Error fetching previous day data:', err);
        }
    };

    // فیلتەری پێواڕەخستراوی داتاکان (نوێکراو)
    const filterDataByDateRange = (data) => {
        return data.filter(item => {
            const itemDate = item.date || item.created_at?.split('T')[0];
            if (!itemDate) return false;
            return itemDate >= dateRange.startDate && itemDate <= dateRange.endDate;
        });
    };

    // Calculate expense statistics
    const calculateExpenseStats = (expensesData) => {
        if (!expensesData.length) {
            return {
                highestExpense: { category: 'هیچ مەسرەفێک نیە', amount: 0 },
                lowestExpense: { category: 'هیچ مەسرەفێک نیە', amount: 0 },
                expenseCounts: [],
                totalExpenses: 0
            };
        }

        let highest = { category: '', amount: 0 };
        let lowest = { category: '', amount: Infinity };
        const categoryCounts = {};

        expensesData.forEach(expense => {
            const amount = parseFloat(expense.amount) || 0;
            const category = expense.category || 'نادیار';

            if (amount > highest.amount) {
                highest = { category, amount };
            }
            
            if (amount > 0 && amount < lowest.amount) {
                lowest = { category, amount };
            }

            if (!categoryCounts[category]) {
                categoryCounts[category] = { category, count: 0, totalAmount: 0 };
            }
            categoryCounts[category].count += 1;
            categoryCounts[category].totalAmount += amount;
        });

        if (lowest.amount === Infinity && expensesData.length > 0) {
            const firstExpense = expensesData[0];
            lowest = { 
                category: firstExpense.category || 'نادیار', 
                amount: parseFloat(firstExpense.amount) || 0 
            };
        }

        const expenseCounts = Object.values(categoryCounts)
            .sort((a, b) => b.totalAmount - a.totalAmount);

        const totalExpenses = expensesData.reduce((sum, expense) => 
            sum + (parseFloat(expense.amount) || 0), 0);

        return {
            highestExpense: highest,
            lowestExpense: lowest,
            expenseCounts,
            totalExpenses
        };
    };

    // Calculate sales statistics
    const calculateSalesStats = (salesData) => {
        if (!salesData.length) {
            return {
                highestSale: { customer_name: 'هیچ فرۆشتنێک نیە', amount: 0 },
                lowestSale: { customer_name: 'هیچ فرۆشتنێک نیە', amount: 0 },
                totalSales: 0,
                salesCounts: [],
                customerTypes: { individual: 0, company: 0 }
            };
        }

        let highest = { customer_name: '', amount: 0 };
        let lowest = { customer_name: '', amount: Infinity };
        const productCounts = {};
        let individualCount = 0;
        let companyCount = 0;

        salesData.forEach(sale => {
            const amount = parseFloat(sale.total_amount) / 2 || 0;
            const customerName = sale.customer_name || 'نادیار';
            const productType = sale.product_type || 'نادیار';
            const customerType = sale.unit == 1 ? 'individual' : 'company';

            if (amount > highest.amount) {
                highest = { customer_name: customerName, amount };
            }

            if (amount > 0 && amount < lowest.amount) {
                lowest = { customer_name: customerName, amount };
            }

            if (!productCounts[productType]) {
                productCounts[productType] = { product_type: productType, count: 0, totalAmount: 0 };
            }
            productCounts[productType].count += 1;
            productCounts[productType].totalAmount += amount;

            if (customerType === 'individual') {
                individualCount += 1;
            } else {
                companyCount += 1;
            }
        });

        if (lowest.amount === Infinity && salesData.length > 0) {
            const firstSale = salesData[0];
            lowest = { 
                customer_name: firstSale.customer_name || 'نادیار', 
                amount: parseFloat(firstSale.total_amount) / 2 || 0 
            };
        }

        const salesCounts = Object.values(productCounts)
            .sort((a, b) => b.totalAmount - a.totalAmount);

        const totalSales = salesData.reduce((sum, sale) => 
            sum + (parseFloat(sale.total_amount) / 2 - (parseFloat(sale.gift || 0)) || 0), 0);

        return {
            highestSale: highest,
            lowestSale: lowest,
            totalSales,
            salesCounts,
            customerTypes: {
                individual: individualCount,
                company: companyCount
            }
        };
    };

    const fetchTodayData = async () => {
        try {
            setLoading(true);
            
            const [expensesResponse, salesResponse] = await Promise.all([
                axios.get(`${API_BASE_URL}/expenseslm`),
                axios.get(`${API_BASE_URL}/saleslm`)
            ]);

            let expensesData = expensesResponse.data?.data || [];
            let salesData = salesResponse.data?.data || [];

            // فیلتەری ڕێکەوت
            expensesData = filterDataByDateRange(expensesData);
            salesData = filterDataByDateRange(salesData);

            // فیلتەری جۆری کاڵا
            if (productTypeFilter !== 'ھەموو') {
                salesData = salesData.filter(sale => sale.product_type === productTypeFilter);
            }

            // فیلتەری جۆری پارەدان
            if (paymentTypeFilter !== 'ھەموو') {
                salesData = salesData.filter(sale => sale.payment_type === paymentTypeFilter);
            }

            // فیلتەری کڕیار
            if (customerFilter) {
                salesData = salesData.filter(sale => 
                    sale.customer_name?.toLowerCase().includes(customerFilter.toLowerCase())
                );
            }

            // فیلتەری شۆفێر
            if (driverFilter) {
                salesData = salesData.filter(sale => 
                    sale.driver_name?.toLowerCase().includes(driverFilter.toLowerCase())
                );
            }

            // فیلتەری ژمارەی سەیارە
            if (carNumberFilter && carNumberFilter !== 'ھەموو') {
                salesData = salesData.filter(sale => 
                    sale.car_number === carNumberFilter
                );
            }

            // فیلتەری ناوی کڕیار
            if (customerNameFilter && customerNameFilter !== 'ھەموو') {
                salesData = salesData.filter(sale => 
                    sale.customer_name === customerNameFilter
                );
            }

            // فیلتەری جۆری کڕیار
            if (customerTypeFilter !== 'ھەموو') {
                salesData = salesData.filter(sale => {
                    if (customerTypeFilter === 'موفرەد') {
                        return sale.unit == 1;
                    } else if (customerTypeFilter === 'جوملە') {
                        return sale.unit == 2;
                    }
                    return true;
                });
            }

            // فیلتەری نرخ
            if (amountRange.min || amountRange.max) {
                salesData = salesData.filter(sale => {
                    const amount = parseFloat(sale.total_amount) / 2 || 0;
                    const min = amountRange.min ? parseFloat(amountRange.min) : 0;
                    const max = amountRange.max ? parseFloat(amountRange.max) : Infinity;
                    return amount >= min && amount <= max;
                });
            }

            // هێنان و فیلتەرکردنی داتاکانی مووچە
            await fetchSalaryData();

            // Calculate expense statistics
            const expenseStats = calculateExpenseStats(expensesData);
            setExpenseStats(expenseStats);

            // Calculate sales statistics
            const salesStats = calculateSalesStats(salesData);
            setSalesStats(salesStats);

            // مەسرەفەکان
            const todayExpenses = expensesData
                .reduce((sum, expense) => {
                    const amount = parseFloat(expense.amount) || 0;
                    return sum + amount;
                }, 0);

            // مەسرەفی دیاری
            const giftExpenses = expensesData
                .reduce((sum, expense) => {
                    const giftAmount = parseFloat(expense.gift || 0) || 0;
                    return sum + giftAmount;
                }, 0);

            // فرۆشتنەکان
            const todaySales = salesData
                .reduce((sum, sale) => sum + (parseFloat(sale.total_amount) / 2 || 0), 0);

            // دیاری لە فرۆشتن
            const giftFromSales = salesData
                .reduce((sum, sale) => sum + (parseFloat(sale.gift || 0) || 0), 0);

            // کۆی دیاری
            const totalGift = giftExpenses + giftFromSales;

            // واسڵکراو و واسڵنەکراو بۆ فرۆشتن
            const settledSales = salesData
                .filter(sale => sale.payment_type === 'واسڵ')
                .reduce((sum, sale) => sum + (parseFloat(sale.total_amount) / 2 || 0), 0);

            const unsettledSales = salesData
                .filter(sale => sale.payment_type === 'قەرز')
                .reduce((sum, sale) => sum + (parseFloat(sale.total_amount) / 2 || 0), 0);
            
            // واسڵکراو و واسڵنەکراو بۆ مەسرەف
            const settledExpenses = expensesData
                .filter(expense => expense.payment_type === 'واسڵ کراوە')
                .reduce((sum, expense) => {
                    const amount = parseFloat(expense.amount) || 0;
                    const giftAmount = parseFloat(expense.gift || 0) || 0;
                    return sum + amount + giftAmount;
                }, 0);

            const unsettledExpenses = expensesData
                .filter(expense => expense.payment_type === 'واسڵ نەکراوە')
                .reduce((sum, expense) => {
                    const amount = parseFloat(expense.amount) || 0;
                    const giftAmount = parseFloat(expense.gift || 0) || 0;
                    return sum + amount + giftAmount;
                }, 0);

            // قازانج
            const totalExpensesIncludingGift = todayExpenses + giftExpenses;
            const totalExpensesWithSalaries = totalExpensesIncludingGift + salaryData.salaryExpenses;
            const todayProfit = (todaySales - totalExpensesWithSalaries) - totalGift;
            const profitWithoutSalaries = (todaySales - totalExpensesIncludingGift) - totalGift;

            // ئاماری کاڵاکان
            const productStatistics = calculateProductStats(salesData);

            setTodayData({
                expenses: todayExpenses,
                salary: salaryData.salaryExpenses,
                sales: todaySales,
                settled: settledSales,
                unsettled: unsettledSales,
                profit: todayProfit,
                profitWithoutSalaries: profitWithoutSalaries,
                giftExpenses: giftExpenses,
                giftFromSales: giftFromSales,
                totalGift: totalGift,
                totalExpensesIncludingGift: totalExpensesIncludingGift,
                settledExpenses: settledExpenses,
                unsettledExpenses: unsettledExpenses,
            });

            setProductStats(productStatistics);
            generateDynamicNotifications({
                todaySales,
                todayExpenses,
                todayProfit,
                profitWithoutSalaries,
                unsettledSales,
                salesData,
                previousDayData,
                totalGift,
                giftFromSales,
                giftExpenses
            });

        } catch (err) {
            setError('هەڵە لە هێنانی داتاکان: ' + err.message);
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    const generateDynamicNotifications = (data) => {
        const {
            todaySales,
            todayExpenses,
            todayProfit,
            profitWithoutSalaries,
            unsettledSales,
            salesData,
            previousDayData,
            totalGift,
            giftFromSales,
            giftExpenses
        } = data;

        const newNotifications = [];
        const currentTime = new Date().toLocaleTimeString("ar-IQ", {
            timeZone: "Asia/Baghdad",
            hour12: true,
            hour: "2-digit",
            minute: "2-digit"
        });

        // ئاگاداری فرۆشتن بەراورد بە ڕۆژی پێشوو
        if (previousDayData) {
            const salesChange = todaySales - previousDayData.sales;
            const salesChangePercent = previousDayData.sales > 0 ? 
                ((salesChange / previousDayData.sales) * 100).toFixed(1) : 0;

            if (salesChange < 0) {
                newNotifications.push({
                    id: 1,
                    type: 'warning',
                    message: `فرۆشتنەکانی ئەمڕۆ ${Math.abs(salesChange).toLocaleString()} د. کەمترە لە ڕۆژی پێشوو (${Math.abs(salesChangePercent)}%)`,
                    time: currentTime,
                    priority: 'high'
                });
            } else if (salesChange > 0) {
                newNotifications.push({
                    id: 2,
                    type: 'success',
                    message: `فرۆشتنەکانی ئەمڕۆ ${salesChange.toLocaleString()} د. زیاترە لە ڕۆژی پێشوو (+${salesChangePercent}%)`,
                    time: currentTime,
                    priority: 'medium'
                });
            }
        }

        // ئاگاداری فرۆشتنە واسڵنەکراوەکان
        const unsettledCount = salesData.filter(sale => sale.payment_type === 'قەرز').length;
        if (unsettledCount > 0) {
            newNotifications.push({
                id: 3,
                type: 'warning',
                message: `${unsettledCount} فرۆشتنەی واسڵ نەکراو هەیە بە کۆی گشتی ${unsettledSales.toLocaleString()} د.`,
                time: currentTime,
                priority: 'high'
            });
        }

        // ئاگاداری قازانج
        if (todayProfit < 0) {
            newNotifications.push({
                id: 4,
                type: 'error',
                message: `زیانی ئەمڕۆ: ${Math.abs(todayProfit).toLocaleString()} د.`,
                time: currentTime,
                priority: 'high'
            });
        } else if (todayProfit > todaySales * 0.3) {
            newNotifications.push({
                id: 5,
                type: 'success',
                message: `قازانجی ئەمڕۆ باشە: ${todayProfit.toLocaleString()} د.`,
                time: currentTime,
                priority: 'medium'
            });
        }

        // ئاگاداری قازانج بەبێ مووچە
        if (todayProfit < 0 && profitWithoutSalaries > 0) {
            newNotifications.push({
                id: 6,
                type: 'info',
                message: `قازانج بەبێ مووچە: ${profitWithoutSalaries.toLocaleString()} د.`,
                time: currentTime,
                priority: 'medium'
            });
        }

        // ئاگاداری مەسرەفی زۆر
        if (todayData.totalExpensesIncludingGift > todaySales * 0.5) {
            newNotifications.push({
                id: 7,
                type: 'warning',
                message: `مەسرەفی ئەمڕۆ زۆرە: ${todayData.totalExpensesIncludingGift.toLocaleString()} د. (${((todayData.totalExpensesIncludingGift/todaySales)*100).toFixed(1)}% لە فرۆشتن)`,
                time: currentTime,
                priority: 'medium'
            });
        }

        // ئاگاداری دیاری
        if (totalGift > 0) {
            newNotifications.push({
                id: 8,
                type: 'info',
                message: `کۆی دیاری: ${totalGift.toLocaleString()} د. `,
                time: currentTime,
                priority: 'medium'
            });
        }

        // ئاگاداری کەمی فرۆشتن
        if (salesData.length === 0 && new Date().getHours() >= 12) {
            newNotifications.push({
                id: 9,
                type: 'info',
                message: 'هیچ فرۆشتنێکی ئەمڕۆ تۆمار نەکراوە',
                time: currentTime,
                priority: 'low'
            });
        }

        // ئاگاداری مووچە
        if (salaryData.unpaidSalaries > 0) {
            newNotifications.push({
                id: 10,
                type: 'warning',
                message: `مووچەی دراو نەکراو: ${salaryData.unpaidSalaries.toLocaleString()} د.`,
                time: currentTime,
                priority: 'medium'
            });
        }

        setNotifications(newNotifications.sort((a, b) => {
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            return priorityOrder[b.priority] - priorityOrder[a.priority];
        }));
    };

    const calculateProductStats = (salesData) => {
        const stats = salesData.reduce((acc, sale) => {
            const productType = sale.product_type || 'نادیار';
            const amount = parseFloat(sale.total_amount) / 2 || 0;
            const gift = parseFloat(sale.gift || 0) || 0;
            const netAmount = amount;
            
            if (!acc[productType]) {
                acc[productType] = {
                    product_type: productType,
                    total_sales: 0,
                    total_gift: 0,
                    net_sales: 0,
                    count: 0,
                    settled: 0,
                    unsettled: 0
                };
            }
            
            acc[productType].total_sales += amount;
            acc[productType].total_gift += gift;
            acc[productType].net_sales += netAmount;
            acc[productType].count += 1;
            
            if (sale.payment_type === 'واسڵ') {
                acc[productType].settled += netAmount;
            } else if (sale.payment_type === 'قەرز') {
                acc[productType].unsettled += netAmount;
            }
            
            return acc;
        }, {});
        
        return Object.values(stats).sort((a, b) => b.net_sales - a.net_sales);
    };

    const fetchTableData = async (tableType) => {
        try {
            setTableLoading(true);
            setActiveTable(tableType);
            
            let response;

            if (tableType === 'expenses') {
                response = await axios.get(`${API_BASE_URL}/expenseslm`);
                let expensesData = response.data?.data || [];
                expensesData = filterDataByDateRange(expensesData);
                
                // فیلتەری جۆری پارەدان بۆ مەسرەف
                if (expensePaymentFilter !== 'ھەموو') {
                    expensesData = expensesData.filter(expense => 
                        expense.payment_type === expensePaymentFilter
                    );
                }

                // فیلتەری جۆری مەسرەف
                if (expenseCategoryFilter !== 'ھەموو') {
                    expensesData = expensesData.filter(expense => 
                        expense.category === expenseCategoryFilter
                    );
                }
                
                setTableData(expensesData);
            } else if (tableType === 'sales') {
                response = await axios.get(`${API_BASE_URL}/saleslm`);
                let salesData = response.data?.data || [];
                salesData = filterDataByDateRange(salesData);
                
                // فیلتەرەکان
                if (productTypeFilter !== 'ھەموو') {
                    salesData = salesData.filter(sale => sale.product_type === productTypeFilter);
                }
                if (paymentTypeFilter !== 'ھەموو') {
                    salesData = salesData.filter(sale => sale.payment_type === paymentTypeFilter);
                }
                if (customerFilter) {
                    salesData = salesData.filter(sale => 
                        sale.customer_name?.toLowerCase().includes(customerFilter.toLowerCase())
                    );
                }
                if (driverFilter) {
                    salesData = salesData.filter(sale => 
                        sale.driver_name?.toLowerCase().includes(driverFilter.toLowerCase())
                    );
                }
                if (carNumberFilter && carNumberFilter !== 'ھەموو') {
                    salesData = salesData.filter(sale => 
                        sale.car_number === carNumberFilter
                    );
                }
                if (customerNameFilter && customerNameFilter !== 'ھەموو') {
                    salesData = salesData.filter(sale => 
                        sale.customer_name === customerNameFilter
                    );
                }
                // فیلتەری جۆری کڕیار
                if (customerTypeFilter !== 'ھەموو') {
                    salesData = salesData.filter(sale => {
                        if (customerTypeFilter === 'موفرەد') {
                            return sale.unit == 1;
                        } else if (customerTypeFilter === 'جوملە') {
                            return sale.unit == 2;
                        }
                        return true;
                    });
                }
                
                setTableData(salesData);
            } else if (tableType === 'settled') {
                response = await axios.get(`${API_BASE_URL}/saleslm`);
                let salesData = response.data?.data || [];
                salesData = filterDataByDateRange(salesData);
                const settledSales = salesData.filter(sale => 
                    sale.payment_type === 'واسڵ'
                );
                setTableData(settledSales);
            } else if (tableType === 'unsettled') {
                response = await axios.get(`${API_BASE_URL}/saleslm`);
                let salesData = response.data?.data || [];
                salesData = filterDataByDateRange(salesData);
                const unsettledSales = salesData.filter(sale => 
                    sale.payment_type === 'قەرز'
                );
                setTableData(unsettledSales);
            } else if (tableType === 'profit') {
                const [expensesResponse, salesResponse] = await Promise.all([
                    axios.get(`${API_BASE_URL}/expenseslm`),
                    axios.get(`${API_BASE_URL}/saleslm`)
                ]);
                
                let expensesData = expensesResponse.data?.data || [];
                let salesData = salesResponse.data?.data || [];
                
                expensesData = filterDataByDateRange(expensesData);
                salesData = filterDataByDateRange(salesData);
                
                const profitData = salesData.map(sale => {
                    const saleAmount = parseFloat(sale.total_amount) / 2 || 0;
                    const giftAmount = parseFloat(sale.gift || 0) || 0;
                    const netSaleAmount = saleAmount - giftAmount;
                    const estimatedProfit = netSaleAmount * 0.2;
                    const expenses = netSaleAmount * 0.8;
                    
                    return {
                        ...sale,
                        original_amount: saleAmount,
                        gift: giftAmount,
                        net_amount: netSaleAmount,
                        profit: estimatedProfit,
                        expenses: expenses
                    };
                });
                
                setTableData(profitData);
            } else if (tableType === 'products') {
                response = await axios.get(`${API_BASE_URL}/saleslm`);
                let salesData = response.data?.data || [];
                salesData = filterDataByDateRange(salesData);
                
                // فیلتەری جۆری کاڵا
                if (productTypeFilter !== 'ھەموو') {
                    salesData = salesData.filter(sale => sale.product_type === productTypeFilter);
                }
                
                // فیلتەری واسڵ کراو/نەکراو
                if (paymentTypeFilter !== 'ھەموو') {
                    salesData = salesData.filter(sale => {
                        if (paymentTypeFilter === 'واسڵ') {
                            return sale.payment_type === 'واسڵ';
                        } else if (paymentTypeFilter === 'قەرز') {
                            return sale.payment_type === 'قەرز';
                        }
                        return true;
                    });
                }
                
                const productStats = calculateProductStats(salesData);
                setTableData(productStats);
            } else if (tableType === 'gift') {
                const [expensesResponse, salesResponse] = await Promise.all([
                    axios.get(`${API_BASE_URL}/expenseslm`),
                    axios.get(`${API_BASE_URL}/saleslm`)
                ]);
                
                let expensesData = expensesResponse.data?.data || [];
                let salesData = salesResponse.data?.data || [];
                
                expensesData = filterDataByDateRange(expensesData);
                salesData = filterDataByDateRange(salesData);

                const giftData = [
                    ...expensesData.filter(expense => expense.gift > 0).map(expense => ({
                        ...expense,
                        type: 'مەسرەف',
                        source: 'خەرجی'
                    })),
                    ...salesData.filter(sale => sale.gift > 0).map(sale => ({
                        ...sale,
                        type: 'فرۆشتن',
                        source: 'فرۆشتن'
                    }))
                ];
                
                setTableData(giftData);
            } else if (tableType === 'salaries') {
    response = await axios.get(`${API_BASE_URL}/salary_statistics`);
    let salaryData = response.data?.data || [];
    
    // فیلتەرکردن بەپێی بەروارەکان
    let filteredSalaries = filterDataByDateRange(salaryData);
    
    // فیلتەری مانگ و ساڵ
    if (salaryFilter.month !== 'ھەموو' && salaryFilter.year !== 'ھەموو') {
        filteredSalaries = filteredSalaries.filter(salary => {
            const salaryDate = salary.created_at ? new Date(salary.created_at) : new Date();
            const salaryMonth = salaryDate.getMonth() + 1;
            const salaryYear = salaryDate.getFullYear();
            
            return salaryMonth === parseInt(salaryFilter.month) && 
                   salaryYear === parseInt(salaryFilter.year);
        });
    }
    
    // فیلتەری دۆخ
    if (salaryFilter.status !== 'ھەموو') {
        filteredSalaries = filteredSalaries.filter(salary => {
            if (salaryFilter.status === 'دراو') {
                return salary.salary_received == 1 || salary.salary_received === true;
            } else if (salaryFilter.status === 'دراو نەکراو') {
                return salary.salary_received == 0 || salary.salary_received === false;
            }
            return true;
        });
    }
    
    setTableData(filteredSalaries);
}

        } catch (err) {
            console.error('Error fetching table data:', err);
        } finally {
            setTableLoading(false);
        }
    };

    // ڕیستکردنی فیلتەرەکان
    const resetFilters = () => {
        setDateRange({
            startDate: new Date().toISOString().split('T')[0],
            endDate: new Date().toISOString().split('T')[0]
        });
        setProductTypeFilter('ھەموو');
        setPaymentTypeFilter('ھەموو');
        setCustomerFilter('');
        setDriverFilter('');
        setCarNumberFilter('ھەموو');
        setCustomerNameFilter('ھەموو');
        setCustomerTypeFilter('ھەموو');
        setAmountRange({ min: '', max: '' });
        setSearchTerm('');
        setExpensePaymentFilter('ھەموو');
        setExpenseCategoryFilter('ھەموو');
        setSalaryFilter({
            month: new Date().getMonth() + 1,
            year: new Date().getFullYear(),
            status: 'ھەموو'
        });
    };

    const search = async () => {
        await fetchTableData('expenses');
    };

    const searchSales = async () => {
        await fetchTableData('sales');
    };

    const searchSalaries = async () => {
        await fetchTableData('salaries');
    };

    const filteredTableData = tableData.filter(item => {
        if (!searchTerm) return true;
        
        if (activeTable === 'expenses') return true;
        
        const searchLower = searchTerm.toLowerCase();
        return Object.values(item).some(value => 
            String(value).toLowerCase().includes(searchLower)
        );
    });

    const closeTable = () => {
        setActiveTable(null);
        setTableData([]);
        setSearchTerm('');
        setProductTypeFilter('ھەموو');
        setPaymentTypeFilter('ھەموو');
        setCustomerFilter('');
        setDriverFilter('');
        setCarNumberFilter('ھەموو');
        setCustomerNameFilter('ھەموو');
        setCustomerTypeFilter('ھەموو');
        setAmountRange({ min: '', max: '' });
        setSearchTerm('');
        setExpensePaymentFilter('ھەموو');
        setExpenseCategoryFilter('ھەموو');
    };

    const getNotificationIcon = (type) => {
        switch (type) {
            case 'success': return '✅';
            case 'warning': return '⚠️';
            case 'error': return '❌';
            case 'info': return 'ℹ️';
            default: return '📢';
        }
    };

    const getNotificationColor = (type) => {
        switch (type) {
            case 'success': return darkMode ? 'bg-green-900/50 border-green-700' : 'bg-green-50 border-green-200';
            case 'warning': return darkMode ? 'bg-yellow-900/50 border-yellow-700' : 'bg-yellow-50 border-yellow-200';
            case 'error': return darkMode ? 'bg-red-900/50 border-red-700' : 'bg-red-50 border-red-200';
            case 'info': return darkMode ? 'bg-blue-900/50 border-blue-700' : 'bg-blue-50 border-blue-200';
            default: return darkMode ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-200';
        }
    };

    const getTableTitle = () => {
        switch (activeTable) {
            case 'expenses': return 'مەسرەفەکان';
            case 'sales': return 'فرۆشتنەکان';
            case 'settled': return 'واسڵ کراوەکان';
            case 'unsettled': return 'واسڵ نەکراوەکان';
            case 'profit': return 'قازانج';
            case 'products': return 'ئاماری کاڵاکان';
            case 'gift': return 'دیاریەکان';
            case 'salaries': return 'مووچەکان';
            default: return '';
        }
    };

    const getTableColumns = () => {
        switch (activeTable) {
            case 'expenses':
                return ['جۆر', 'نرخ', 'بڕ', 'یەکە', 'کۆمپانیا', 'جۆری پارەدان', "ڕۆژ", "وێنە"];
            case 'sales':
            case 'settled':
            case 'unsettled':
                return ['جۆری کاڵا', 'ناوی کڕیار','ژمارە موبایل ی کڕیار', 'ناوی شۆفێر','بڕ' , 'جۆری کڕیار' , 'نرخ',  'جۆری پارەدان', 'ژمارەی سەیارە'];
            case 'profit':
                return ['جۆری کاڵا', 'ناوی کڕیار', 'بڕی بنەڕەتی', 'دیاری', 'بڕی ڕاستەقینە', 'مەسرەف', 'قازانج'];
            case 'products':
                return ['جۆری کاڵا', 'ژمارەی فرۆش', 'کۆی فرۆش', 'دیاری', 'کۆی ڕاستەقینە', 'واسڵ کراو', 'واسڵ نەکراو'];
            case 'gift':
                return ['ناوی کڕیار', 'ناوی شۆفێر', 'ژمارەی مۆبایل ی کڕیار', 'ژمارەی مۆبایل ی شۆفێر','ژمارەی سەیارە', 'بڕی دیاری'];
            case 'salaries':
                return ['ناو', 'ژمارەی مۆبایل', 'پۆست', 'مووچە', 'دۆخی مووچە', 'ڕێکەوتی دەستکەوت'];
            default:
                return [];
        }
    };

    const renderTableRow = (item, index) => {
        switch (activeTable) {
            case 'expenses':
                const expenseAmount = parseFloat(item.amount || 0);
                const expenseGift = parseFloat(item.gift || 0);
                const expenseTotal = expenseAmount + expenseGift;
                return (
                    <tr key={index} className={`border-b  ${darkMode ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{item.category}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{expenseAmount.toLocaleString()} د.</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{item.quantity || 1}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{item.unit || '-'}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{item.companyName || '-'}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${
                            item.payment_type === "واسڵ کراوە" 
                                ? (darkMode ? "text-green-400" : "text-green-600")
                                : (darkMode ? "text-red-400" : "text-red-600")
                        }`}>
                            {item.payment_type === "واسڵ کراوە" ? "واسڵ کراوە" : "واسڵ نەکراوە"}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{item.date || '-'}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>      {item.receipt && (
                                    <button
                                      onClick={() => handleViewImage(item.receipt)}
                                      className={`p-2 md:p-2 rounded-lg transition-all duration-300 transform hover:scale-110 active:scale-95 ${
                                        darkMode 
                                          ? 'bg-green-900/50 text-green-300 hover:bg-green-800' 
                                          : 'bg-green-100 text-green-600 hover:bg-green-200'
                                      }`}
                                      title="بینینی وێنە"
                                    >
                                      <span className="text-lg md:text-lg">📸</span>
                                    </button>
                                  )}</td>
                    </tr>
                );
            case 'sales':
            case 'settled':
            case 'unsettled':
                const saleOriginalAmount = parseFloat(item.total_amount) / 2 || 0;
                const saleGift = parseFloat(item.gift || 0);
                const saleNetAmount = saleOriginalAmount;
                return (
                    <tr key={index} className={`border-b ${darkMode ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{item.product_type}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{item.customer_name}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-300' : 'text-gray-500'}`}>{item.customer_phone}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-orange-400' : 'text-orange-600'}`}>{item.driver_name}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${darkMode ? 'text-blue-300' : 'text-blue-600'}`}>{item.quantity}</td>
                        <td 
                            className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${
                                item.unit == 1 
                                    ? (darkMode ? 'text-blue-400' : 'text-blue-600')
                                    : item.unit == 2 
                                        ? (darkMode ? 'text-green-400' : 'text-green-600')
                                        : (darkMode ? 'text-gray-400' : 'text-gray-600')
                            }`}
                        >
                            {item.unit == 1 
                                ? "موفرەد" 
                                : item.unit == 2 
                                    ? "جوملە" 
                                    : "-"
                            }
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-orange-400' : 'text-orange-600'}`}>{saleNetAmount.toLocaleString()} د.</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${
                            item.payment_type === "واسڵ" 
                                ? (darkMode ? "text-green-400" : "text-green-600")
                                : (darkMode ? "text-red-400" : "text-red-600")
                        }`}>
                            {item.payment_type === "واسڵ" ? "واسڵ کراوە" : "واسڵ نەکراوە"}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                            {item.car_number || '-'}
                        </td>
                    </tr>
                );
            case 'profit':
                const profitOriginalAmount = parseFloat(item.original_amount || item.total_amount || 0) / 2;
                const profitGift = parseFloat(item.gift || 0);
                const profitNetAmount = parseFloat(item.net_amount || profitOriginalAmount - profitGift);
                const profitExpenses = parseFloat(item.expenses || 0);
                const profitValue = parseFloat(item.profit || 0);
                return (
                    <tr key={index} className={`border-b ${darkMode ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{item.product_type}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{item.customer_name}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-300' : 'text-gray-500'}`}>{profitOriginalAmount.toLocaleString()} د.</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-orange-400' : 'text-orange-600'}`}>{profitGift.toLocaleString()} د.</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${darkMode ? 'text-blue-300' : 'text-blue-600'}`}>{profitNetAmount.toLocaleString()} د.</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-red-400' : 'text-red-600'}`}>{profitExpenses.toLocaleString()} د.</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${
                            profitValue >= 0 
                                ? (darkMode ? "text-green-400" : "text-green-600")
                                : (darkMode ? "text-red-400" : "text-red-600")
                        }`}>
                            {profitValue.toLocaleString()} د.
                        </td>
                    </tr>
                );
            case 'products':
                const productTotalSales = parseFloat(item.total_sales) / 2 || 0;
                const productGift = parseFloat(item.total_gift) / 2 || 0;
                const productNetSales = parseFloat(item.net_sales) / 2 || 0;
                const productSettled = parseFloat(item.settled) / 2 || 0;
                const productUnsettled = parseFloat(item.unsettled) / 2 || 0;
                return (
                    <tr key={index} className={`border-b ${darkMode ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                            {item.product_type}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                            {item.count} فرۆش
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                            {productTotalSales.toLocaleString()} د.
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-orange-400' : 'text-orange-600'}`}>
                            {productGift.toLocaleString()} د.
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${darkMode ? 'text-blue-300' : 'text-blue-600'}`}>
                            {productNetSales.toLocaleString()} د.
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${darkMode ? 'text-green-400' : 'text-green-600'}`}>
                            {productSettled.toLocaleString()} د.
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${darkMode ? 'text-red-400' : 'text-red-600'}`}>
                            {productUnsettled.toLocaleString()} د.
                        </td>
                    </tr>
                );
            case 'gift':
                const giftAmount = parseFloat(item.gift || 0);
                const baseAmount = parseFloat(item.amount || item.total_amount || 0) / 2;
                return (
                    <tr key={index} className={`border-b ${darkMode ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                            {item.customer_name}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                            {item.driver_name}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                            {item.customer_phone}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                            {item.driver_phone}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                            {item.car_number || '-'}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${darkMode ? 'text-orange-400' : 'text-orange-600'}`}>
                            {giftAmount.toLocaleString()} د.
                        </td>
                    </tr>
                );
            case 'salaries':
                const salaryAmount = parseFloat(item.salary || 0);
                const joinDate = item.created_at ? new Date(item.created_at).toLocaleDateString('ar-IQ') : '-';
                
                return (
                    <tr key={index} className={`border-b ${darkMode ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                            {item.name}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                            {item.phone || '-'}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                            {item.role || '-'}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${darkMode ? 'text-blue-300' : 'text-blue-600'}`}>
                            {salaryAmount.toLocaleString()} د.
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${
                            item.salary_received == 1 
                                ? (darkMode ? "text-green-400" : "text-green-600")
                                : (darkMode ? "text-red-400" : "text-red-600")
                        }`}>
                            {item.salary_received == 1 ? "دراو" : "دراو نەکراو"}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                            {joinDate}
                        </td>
                    </tr>
                );
            default:
                return null;
        }
    };

    // Dark mode classes
    const bgGradient = darkMode 
        ? 'from-gray-900 to-gray-800' 
        : 'from-blue-50 to-gray-100';
    
    const cardBg = darkMode 
        ? 'bg-gray-800/80 border-gray-700' 
        : 'bg-white/80 border-white/20';
    
    const textColor = darkMode 
        ? 'text-gray-100' 
        : 'text-gray-800';
    
    const textMuted = darkMode 
        ? 'text-gray-400' 
        : 'text-gray-600';

    if (error) {
        return (
            <div className={`min-h-screen bg-gradient-to-br ${bgGradient} flex flex-col items-center justify-center p-6 pt-[6em] mr-0 lg:mr-64 transition-all duration-300`}>
                <div className={`${cardBg} rounded-2xl shadow-xl p-8 max-w-md w-full border-l-4 border-red-500 backdrop-blur-sm`}>
                    <div className="text-center mb-6">
                        <div className={`w-16 h-16 ${darkMode ? 'bg-red-900' : 'bg-red-100'} rounded-full flex items-center justify-center mx-auto mb-4`}>
                            <span className="text-2xl">⚠️</span>
                        </div>
                        <h3 className={`text-xl font-bold ${textColor} mb-2`}>هەڵە!</h3>
                        <p className={textMuted}>{error}</p>
                    </div>
                    <button 
                        onClick={fetchTodayData}
                        className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white py-3 px-4 rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl"
                    >
                        هەوڵدانەوە
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={`min-h-screen bg-gradient-to-br ${bgGradient} p-6 pt-[6em] mr-0 lg:mr-64 transition-all duration-300`}>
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

            {/* بارەگی سەرەکی */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-10">
                <div className={`${cardBg} backdrop-blur-sm rounded-2xl p-6 shadow-lg border w-full lg:w-auto`}>
                    <h1 className={`text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2 text-center lg:text-right`}>
                        داشبۆردی فرۆشتن و مەسڕف
                    </h1>
                    <p className={`${textMuted} text-lg text-center lg:text-right`}>
                        {dateRange.startDate === dateRange.endDate 
                            ? `ڕۆژ: ${new Date(dateRange.startDate).toLocaleDateString('ar-IQ')}`
                            : `ڕێکەوت: ${new Date(dateRange.startDate).toLocaleDateString('ar-IQ')} بۆ ${new Date(dateRange.endDate).toLocaleDateString('ar-IQ')}`
                        }
                    </p>
                </div>

                {/* فیلتەرەکان */}
                <div className="flex flex-col lg:flex-row gap-10 w-full lg:w-auto">
                    {/* فیلتەری ڕێکەوت */}
                    <div className={`${cardBg} backdrop-blur-sm rounded-2xl p-4 shadow-lg border w-full lg:w-auto`}>
                        <label className={`block text-sm font-medium ${textMuted} mb-2`}>
                            ڕێکەوت:
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="date"
                                value={dateRange.startDate}
                                onChange={(e) => setDateRange(prev => ({...prev, startDate: e.target.value}))}
                                className={`w-full px-3 py-2 rounded-lg border text-sm ${
                                    darkMode 
                                        ? 'bg-gray-700 border-gray-600 text-white' 
                                        : 'bg-white border-gray-300 text-gray-900'
                                } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                            />
                            <p className={`mx-2 self-center ${textMuted}`}>بۆ </p>
                            <input
                                type="date"
                                value={dateRange.endDate}
                                onChange={(e) => setDateRange(prev => ({...prev, endDate: e.target.value}))}
                                className={`w-full px-3 py-2 rounded-lg border text-sm ${
                                    darkMode 
                                        ? 'bg-gray-700 border-gray-600 text-white' 
                                        : 'bg-white border-gray-300 text-gray-900'
                                } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                            />
                        </div>
                    </div>
                </div>
                <div className="flex gap-1 justify-center lg:justify-start w-full lg:w-auto">
                    <button 
                        onClick={resetFilters}
                        className={`${darkMode ? 'bg-red-600 hover:bg-red-700' : 'bg-red-500 hover:bg-red-600'} text-white p-4 rounded-2xl shadow-lg border transition-all duration-200`}
                    >
                        ڕیست
                    </button>
                </div>
            </div>

            {/* نۆتیفیکەیشنی داینامیکی */}
            {notifications.length > 0 && (
                <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-8 border`}>
                    <div className="flex items-center justify-between mb-4">
                        <h3 className={`text-xl font-bold ${textColor}`}>
                            ئاگاداریەکان ({notifications.length})
                        </h3>
                        <div className="flex items-center space-x-2 space-x-reverse">
                            <span className={`text-sm ${textMuted}`}>
                                {new Date().toLocaleDateString('ar-IQ')}
                            </span>
                        </div>
                    </div>
                    
                    <div className="space-y-3">
                        {notifications.map((notification) => (
                            <div 
                                key={notification.id}
                                className={`p-4 rounded-xl border-l-4 ${
                                    notification.type === 'success' ? 'border-l-green-500' :
                                    notification.type === 'warning' ? 'border-l-yellow-500' :
                                    notification.type === 'error' ? 'border-l-red-500' :
                                    'border-l-blue-500'
                                } ${getNotificationColor(notification.type)} transition-all duration-200 hover:shadow-md`}
                            >
                                <div className="flex items-start space-x-3 space-x-reverse">
                                    <span className="text-lg mt-1">
                                        {getNotificationIcon(notification.type)}
                                    </span>
                                    <div className="flex-1">
                                        <p className={`text-sm font-medium ${
                                            darkMode ? 'text-gray-200' : 'text-gray-800'
                                        }`}>
                                            {notification.message}
                                        </p>
                                        <p className={`text-xs mt-1 ${
                                            darkMode ? 'text-gray-400' : 'text-gray-500'
                                        }`}>
                                            {notification.time}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* کۆی گشتی فرۆش */}
            <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-6 border`}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className={`text-2xl font-bold ${textColor}`}>
                        کۆی گشتی فرۆش
                    </h2>
                    <button 
                        onClick={() => fetchTableData('sales')}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                    >
                        بینینی 
                    </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* کارتی فرۆشی ڕۆژ */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-blue-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-blue-900' : 'bg-blue-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-blue-300' : 'text-blue-600'}`}>📈</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>کۆی گشتی فرۆش</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {formatNumber(todayData.sales)} د.
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* کارتی واسڵکراو */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-green-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-green-900' : 'bg-green-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-green-300' : 'text-green-600'}`}>✅</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>واسڵ کراو</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {formatNumber(todayData.settled)} د.
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* کارتی واسڵنەکراو */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-yellow-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-yellow-900' : 'bg-yellow-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-yellow-300' : 'text-yellow-600'}`}>⏳</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>واسڵ نەکراو</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {formatNumber(todayData.unsettled)} د.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* کۆی گشتی مەسرەف */}
            <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-6 border`}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className={`text-2xl font-bold ${textColor}`}>
                        کۆی گشتی مەسرەف
                    </h2>
                    <button 
                        onClick={() => fetchTableData('expenses')}
                        className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                    >
                        بینینی 
                    </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* کارتی مەسرەفی ڕۆژ */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-red-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-red-900' : 'bg-red-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-red-300' : 'text-red-600'}`}>💰</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>کۆی گشتی مەسرەف</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {formatNumber(todayData.totalExpensesIncludingGift)} د.
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* کارتی واسڵکراوی مەسرەف */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-green-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-green-900' : 'bg-green-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-green-300' : 'text-green-600'}`}>✅</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>واسڵ کراو</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {formatNumber(todayData.settledExpenses)} د.
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* کارتی واسڵنەکراوی مەسرەف */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-yellow-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-yellow-900' : 'bg-yellow-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-yellow-300' : 'text-yellow-600'}`}>⏳</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>واسڵ نەکراو</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {formatNumber(todayData.unsettledExpenses)} د.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* کۆی گشتی مووچەکان */}
            <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-8 border`}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className={`text-2xl font-bold ${textColor}`}>
                        کۆی گشتی مووچەکان
                    </h2>
                    <button 
                        onClick={() => fetchTableData('salaries')}
                        className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                    >
                        بینینی 
                    </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* کارتی کۆی مووچە */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-indigo-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-indigo-900' : 'bg-indigo-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-indigo-300' : 'text-indigo-600'}`}>💰</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>کۆی گشتی مووچە</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {formatNumber(salaryData.totalSalaries)} د.
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* کارتی مووچەی دراو */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-green-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-green-900' : 'bg-green-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-green-300' : 'text-green-600'}`}>✅</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>مووچەی دراو</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {formatNumber(salaryData.paidSalaries)} د.
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* کارتی مووچەی دراو نەکراو */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-yellow-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-yellow-900' : 'bg-yellow-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-yellow-300' : 'text-yellow-600'}`}>⏳</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>مووچەی دراو نەکراو</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {formatNumber(salaryData.unpaidSalaries)} د.
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* کارتی ژمارەی کارمەند */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-blue-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-blue-900' : 'bg-blue-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-blue-300' : 'text-blue-600'}`}>👥</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>ژمارەی کارمەند</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {salaryData.totalEmployees}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* بەشی قازانج */}
            <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-8 border`}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className={`text-2xl font-bold ${textColor}`}>
                        کۆی گشتی قازانجەکان
                    </h2>
                    <button 
                      onClick={() => fetchTableData('profit')}
                        className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                    >
                        بینینی 
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* کارتی قازانجی ڕۆژ */}
                    <button 
                      
                        className={`${darkMode ? 'bg-gray-800 hover:bg-gray-700 border-gray-600' : 'bg-white hover:bg-gray-50 border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 ${
                            todayData.profit >= 0 ? 'border-green-500' : 'border-red-500'
                        } hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer text-left border`}
                    >
                        <div className="flex items-center">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ml-3 ${
                                todayData.profit >= 0 
                                    ? (darkMode ? 'bg-green-900' : 'bg-green-100')
                                    : (darkMode ? 'bg-red-900' : 'bg-red-100')
                            }`}>
                                <span className={`text-xl ${
                                    todayData.profit >= 0 
                                        ? (darkMode ? 'text-green-300' : 'text-green-600')
                                        : (darkMode ? 'text-red-300' : 'text-red-600')
                                }`}>
                                    {todayData.profit >= 0 ? '💹' : '🔻'}
                                </span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>کۆی گشتی قازانج</h3>
                                <div className={`text-xl font-bold ${
                                    todayData.profit >= 0 
                                        ? (darkMode ? 'text-green-400' : 'text-green-600')
                                        : (darkMode ? 'text-red-400' : 'text-red-600')
                                }`}>
                                    {todayData.profit.toLocaleString()} د.
                                </div>
                            </div>
                        </div>
                    </button>

                    {/* کارتی قازانج بەبێ مووچە */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-teal-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-teal-900' : 'bg-teal-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-teal-300' : 'text-teal-600'}`}>💎</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>قازانج بەبێ مووچە</h3>
                                <div className={`text-xl font-bold ${
                                    todayData.profitWithoutSalaries >= 0 
                                        ? (darkMode ? 'text-teal-400' : 'text-teal-600')
                                        : (darkMode ? 'text-red-400' : 'text-red-600')
                                }`}>
                                    {todayData.profitWithoutSalaries.toLocaleString()} د.
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* کارتی قازانجی پاک */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-indigo-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-indigo-900' : 'bg-indigo-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-indigo-300' : 'text-indigo-600'}`}>💰</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>قازانجی واسڵ کراوەکان</h3>
                                <div className={`text-xl font-bold ${
                                    (todayData.profit - todayData.unsettled) >= 0 
                                        ? (darkMode ? 'text-indigo-400' : 'text-indigo-600')
                                        : (darkMode ? 'text-red-400' : 'text-red-600')
                                }`}>
                                    {(todayData.profit - todayData.unsettled).toLocaleString()} د.
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* کارتی قازانجی ڕێژەیی */}
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-cyan-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-cyan-900' : 'bg-cyan-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-cyan-300' : 'text-cyan-600'}`}>📊</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>ڕێژەی قازانج</h3>
                                <div className={`text-xl font-bold ${
                                    todayData.sales > 0 
                                        ? (todayData.profit/todayData.sales * 100 >= 0 
                                            ? (darkMode ? 'text-cyan-400' : 'text-cyan-600')
                                            : (darkMode ? 'text-red-400' : 'text-red-600'))
                                        : (darkMode ? 'text-gray-400' : 'text-gray-600')
                                }`}>
                                    {todayData.sales > 0 ? ((todayData.profit/todayData.sales * 100).toFixed(1) + '%') : '0%'}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* تابلەی داتاکان */}
            {activeTable && (
                <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg  pt-4 px-2 mb-8 border`}>
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
                        <h3 className={`text-2xl font-bold ${textColor}`}>
                            {getTableTitle()} ({filteredTableData.length})
                        </h3>
                        
                        <div className="flex flex-col lg:flex-row gap-4 w-full lg:w-auto">
                            <button 
                                onClick={closeTable}
                                className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                            >
                                داخستن
                            </button>
                        </div>
                    </div>

                    {/* ئاماری مەسرەفەکان - تەنها کاتێک کە تابلەی مەسرەف کراوەیە */}
                    {activeTable === 'expenses' && expenseStats.expenseCounts.length > 0 && (
                        <div className={`mb-6 p-4 rounded-xl border ${
                            darkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'
                        }`}>
                            <h4 className={`text-lg font-bold mb-3 ${textColor}`}>ئاماری مەسرەفەکان</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* زۆرترین مەسرەف */}
                                <div className={`p-3 rounded-lg ${
                                    darkMode ? 'bg-red-900/30 border-red-700' : 'bg-red-50 border-red-200'
                                } border`}>
                                    <div className="flex items-center justify-between">
                                        <span className={`text-sm font-medium ${
                                            darkMode ? 'text-red-300' : 'text-red-700'
                                        }`}>زۆرترین مەسرەف</span>
                                        <span className="text-lg">📈</span>
                                    </div>
                                    <div className={`text-lg font-bold mt-1 ${
                                        darkMode ? 'text-red-400' : 'text-red-600'
                                    }`}>
                                        {expenseStats.highestExpense.amount.toLocaleString()} د.
                                    </div>
                                    <div className={`text-xs mt-1 ${
                                        darkMode ? 'text-red-300' : 'text-red-500'
                                    }`}>
                                       جۆر :  {expenseStats.highestExpense.category}
                                    </div>
                                </div>
                            </div>

                            {/* لیستی جۆرەکانی مەسرەف */}
                            <div className="mt-4">
                                <h5 className={`text-md font-semibold mb-2 ${textColor}`}>جۆرەکانی مەسرەف</h5>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                    {expenseStats.expenseCounts.slice(0, 8).map((expense, index) => (
                                        <div key={index} className={`p-2 rounded-lg text-center ${
                                            darkMode ? 'bg-gray-600' : 'bg-gray-100'
                                        }`}>
                                            <div className={`text-sm font-medium ${
                                                darkMode ? 'text-gray-200' : 'text-gray-700'
                                            }`}>{expense.category}</div>
                                            <div className={`text-xs ${
                                                darkMode ? 'text-gray-400' : 'text-gray-500'
                                            }`}>
                                                {expense.count} جار - {expense.totalAmount.toLocaleString()} د.
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ئاماری فرۆشتنەکان - تەنها کاتێک کە تابلەی فرۆشتن کراوەیە */}
                    {activeTable === 'sales' && salesStats.salesCounts.length > 0 && (
                        <div className={`mb-6 p-4 rounded-xl border ${
                            darkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'
                        }`}>
                            <h4 className={`text-lg font-bold mb-3 ${textColor}`}>ئاماری فرۆشتنەکان</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {/* زۆرترین فرۆشتن */}
                                <div className={`p-3 rounded-lg ${
                                    darkMode ? 'bg-green-900/30 border-green-700' : 'bg-green-50 border-green-200'
                                } border`}>
                                    <div className="flex items-center justify-between">
                                        <span className={`text-sm font-medium ${
                                            darkMode ? 'text-green-300' : 'text-green-700'
                                        }`}>زۆرترین فرۆشتن</span>
                                        <span className="text-lg">📈</span>
                                    </div>
                                    <div className={`text-lg font-bold mt-1 ${
                                        darkMode ? 'text-green-400' : 'text-green-600'
                                    }`}>
                                        {salesStats.highestSale.amount.toLocaleString()} د.
                                    </div>
                                    <div className={`text-xs mt-1 ${
                                        darkMode ? 'text-green-300' : 'text-green-500'
                                    }`}>
                                        ناویی کڕیارەکە: {salesStats.highestSale.customer_name}
                                    </div>
                                </div>
                                {/* کەمترین فرۆشتن */}
                                <div className={`p-3 rounded-lg ${
                                    darkMode ? 'bg-yellow-900/30 border-yellow-700' : 'bg-yellow-50 border-yellow-200'
                                } border`}>
                                    <div className="flex items-center justify-between">
                                        <span className={`text-sm font-medium ${
                                            darkMode ? 'text-yellow-300' : 'text-yellow-700'
                                        }`}>کەمترین فرۆشتن</span>
                                        <span className="text-lg">📉</span>
                                    </div>
                                    <div className={`text-lg font-bold mt-1 ${
                                        darkMode ? 'text-yellow-400' : 'text-yellow-600'
                                    }`}>
                                        {salesStats.lowestSale.amount.toLocaleString()} د.
                                    </div>
                                    <div className={`text-xs mt-1 ${
                                        darkMode ? 'text-yellow-300' : 'text-yellow-500'
                                    }`}>
                                        {salesStats.lowestSale.customer_name}
                                    </div>
                                </div>

                                {/* جۆری کڕیار */}
                                <div className={`p-3 rounded-lg ${
                                    darkMode ? 'bg-purple-900/30 border-purple-700' : 'bg-purple-50 border-purple-200'
                                } border`}>
                                    <div className="flex items-center justify-between">
                                        <span className={`text-sm font-medium ${
                                            darkMode ? 'text-purple-300' : 'text-purple-700'
                                        }`}>جۆری کڕیار</span>
                                        <span className="text-lg">👥</span>
                                    </div>
                                    <div className={`text-lg font-bold mt-1 ${
                                        darkMode ? 'text-purple-400' : 'text-purple-600'
                                    }`}>
                                        {salesStats.customerTypes.individual + salesStats.customerTypes.company}
                                    </div>
                                    <div className={`text-xs mt-1 ${
                                        darkMode ? 'text-purple-300' : 'text-purple-500'
                                    }`}>
                                        {salesStats.customerTypes.individual} موفرەد - {salesStats.customerTypes.company} جوملە
                                    </div>
                                </div>
                            </div>

                            {/* لیستی جۆرەکانی فرۆشتن */}
                            <div className="mt-4">
                                <h5 className={`text-md font-semibold mb-2 ${textColor}`}>جۆرەکانی فرۆشتن</h5>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                    {salesStats.salesCounts.slice(0, 8).map((sale, index) => (
                                        <div key={index} className={`p-2 rounded-lg text-center ${
                                            darkMode ? 'bg-gray-600' : 'bg-gray-100'
                                        }`}>
                                            <div className={`text-sm font-medium ${
                                                darkMode ? 'text-gray-200' : 'text-gray-700'
                                            }`}>{sale.product_type}</div>
                                            <div className={`text-xs ${
                                                darkMode ? 'text-gray-400' : 'text-gray-500'
                                            }`}>
                                                {sale.count} فرۆش - {sale.totalAmount.toLocaleString()} د.
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ئاماری مووچە - تەنها کاتێک کە تابلەی مووچە کراوەیە */}
                    {activeTable === 'salaries' && salaryRecords.length > 0 && (
                        <div className={`mb-6 p-4 rounded-xl border ${
                            darkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-200'
                        }`}>
                            <h4 className={`text-lg font-bold mb-3 ${textColor}`}>ئاماری مووچە</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {/* زۆرترین مووچە */}
                                <div className={`p-3 rounded-lg ${
                                    darkMode ? 'bg-indigo-900/30 border-indigo-700' : 'bg-indigo-50 border-indigo-200'
                                } border`}>
                                    <div className="flex items-center justify-between">
                                        <span className={`text-sm font-medium ${
                                            darkMode ? 'text-indigo-300' : 'text-indigo-700'
                                        }`}>زۆرترین مووچە</span>
                                        <span className="text-lg">💰</span>
                                    </div>
                                    <div className={`text-lg font-bold mt-1 ${
                                        darkMode ? 'text-indigo-400' : 'text-indigo-600'
                                    }`}>
                                        {Math.max(...salaryRecords.map(s => parseFloat(s.salary) || 0)).toLocaleString()} د.
                                    </div>
                                </div>

                                {/* کەمترین مووچە */}
                                <div className={`p-3 rounded-lg ${
                                    darkMode ? 'bg-blue-900/30 border-blue-700' : 'bg-blue-50 border-blue-200'
                                } border`}>
                                    <div className="flex items-center justify-between">
                                        <span className={`text-sm font-medium ${
                                            darkMode ? 'text-blue-300' : 'text-blue-700'
                                        }`}>کەمترین مووچە</span>
                                        <span className="text-lg">💼</span>
                                    </div>
                                    <div className={`text-lg font-bold mt-1 ${
                                        darkMode ? 'text-blue-400' : 'text-blue-600'
                                    }`}>
                                        {Math.min(...salaryRecords.map(s => parseFloat(s.salary) || 0)).toLocaleString()} د.
                                    </div>
                                </div>

                                {/* ڕێژەی مووچەی دراو */}
                                <div className={`p-3 rounded-lg ${
                                    darkMode ? 'bg-green-900/30 border-green-700' : 'bg-green-50 border-green-200'
                                } border`}>
                                    <div className="flex items-center justify-between">
                                        <span className={`text-sm font-medium ${
                                            darkMode ? 'text-green-300' : 'text-green-700'
                                        }`}>ڕێژەی مووچەی دراو</span>
                                        <span className="text-lg">✅</span>
                                    </div>
                                    <div className={`text-lg font-bold mt-1 ${
                                        (salaryData.paidSalaries / salaryData.totalSalaries * 100) >= 80 
                                            ? (darkMode ? 'text-green-400' : 'text-green-600')
                                            : (darkMode ? 'text-yellow-400' : 'text-yellow-600')
                                    }`}>
                                        {salaryData.totalSalaries > 0 ? 
                                            ((salaryData.paidSalaries / salaryData.totalSalaries * 100).toFixed(1) + '%') : '0%'
                                        }
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ===================== SALES FILTERS ===================== */}
                    {activeTable === "sales" && (
                        <div className="grid grid-cols-1  sm:grid-cols-3 mb-6 mr-2 border rounded-lg p-8 lg:grid-cols-3 gap-4 w-full">
                            <div className="flex  md:hidden  items-end w-full">
                                <button
                                    onClick={searchSales}
                                    disabled={exportLoading}
                                    className={`w-full sm:w-auto px-6 py-2 rounded-lg 
                                        text-white font-medium flex items-center justify-center gap-2 transition
                                        ${
                                            exportLoading
                                                ? "bg-blue-400 cursor-not-allowed opacity-50"
                                                : "bg-blue-600 hover:bg-blue-700"
                                        }
                                    `}
                                >
                                    {exportLoading ? "⏳" : "🔍"} گەڕان
                                </button>
                            </div>
                            {/* ===== جۆری پارەدان ===== */}
                            <div className="flex flex-col w-full">
                                <label className={`text-sm mb-1 ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                                    جۆری پارەدان
                                </label>
                                <select
                                    value={paymentTypeFilter}
                                    onChange={(e) => setPaymentTypeFilter(e.target.value)}
                                    className={`px-4 py-2 rounded-lg border w-full ${
                                        darkMode
                                            ? "bg-gray-700 border-gray-600 text-white"
                                            : "bg-gray-50 border-gray-300 text-gray-900"
                                    } focus:ring-2 focus:ring-blue-500`}
                                >
                                    <option value="ھەموو">ھەموو جۆری پارەدان</option>
                                    <option value="واسڵ">واسڵ کراوە</option>
                                    <option value="قەرز">واسڵ نەکراو</option>
                                </select>
                            </div>

                            {/* ===== جۆری کڕیار ===== */}
                            <div className="flex flex-col w-full">
                                <label className={`text-sm mb-1 ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                                    جۆری کڕیار
                                </label>
                                <select
                                    value={customerTypeFilter}
                                    onChange={(e) => setCustomerTypeFilter(e.target.value)}
                                    className={`px-4 py-2 rounded-lg border w-full ${
                                        darkMode
                                            ? "bg-gray-700 border-gray-600 text-white"
                                            : "bg-gray-50 border-gray-300 text-gray-900"
                                    } focus:ring-2 focus:ring-blue-500`}
                                >
                                    <option value="ھەموو">ھەموو جۆرەکان</option>
                                    <option value="موفرەد">موفرەد</option>
                                    <option value="جوملە">جوملە</option>
                                </select>
                            </div>

                            {/* ===== دوگمەی گەڕان ===== */}
                            <div className="flex md:flex hidden items-end w-full">
                                <button
                                    onClick={searchSales}
                                    disabled={exportLoading}
                                    className={`w-full sm:w-auto px-6 py-2 rounded-lg 
                                        text-white font-medium flex items-center justify-center gap-2 transition
                                        ${
                                            exportLoading
                                                ? "bg-blue-400 cursor-not-allowed opacity-50"
                                                : "bg-blue-600 hover:bg-blue-700"
                                        }
                                    `}
                                >
                                    {exportLoading ? "⏳" : "🔍"} گەڕان
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ===================== SALARIES FILTERS ===================== */}
                    {activeTable === "salaries" && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-4 p-4 rounded-xl border shadow-sm mb-4">
                            <div className="flex md:hidden items-end justify-start col-span-1 sm:col-span-3 lg:col-span-1">
                                <button
                                    onClick={searchSalaries}
                                    className="w-full sm:w-auto px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center justify-center gap-2 transition"
                                >
                                    🔍 گەڕان
                                </button>
                            </div>
                            
                            {/* فیلتەری مانگ */}
                            <div className="flex flex-col">
                                <label className={`text-sm mb-1 ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                                    مانگ
                                </label>
                                <select
                                    value={salaryFilter.month}
                                    onChange={(e) => setSalaryFilter(prev => ({...prev, month: e.target.value}))}
                                    className={`px-4 py-2 rounded-lg border ${
                                        darkMode 
                                            ? "bg-gray-700 border-gray-600 text-white"
                                            : "bg-gray-50 border-gray-300 text-gray-900"
                                    } focus:ring-2 focus:ring-blue-500`}
                                >
                                    <option value="1">کانوونی دووەم</option>
                                    <option value="2">شوبات</option>
                                    <option value="3">ئازار</option>
                                    <option value="4">نیسان</option>
                                    <option value="5">ئایار</option>
                                    <option value="6">حوزەیران</option>
                                    <option value="7">تەممووز</option>
                                    <option value="8">ئاب</option>
                                    <option value="9">ئەیلوول</option>
                                    <option value="10">تشرینی یەکەم</option>
                                    <option value="11">تشرینی دووەم</option>
                                    <option value="12">کانوونی یەکەم</option>
                                </select>
                            </div>

                            {/* فیلتەری ساڵ */}
                            <div className="flex flex-col">
                                <label className={`text-sm mb-1 ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                                    ساڵ
                                </label>
                                <select
                                    value={salaryFilter.year}
                                    onChange={(e) => setSalaryFilter(prev => ({...prev, year: e.target.value}))}
                                    className={`px-4 py-2 rounded-lg border ${
                                        darkMode 
                                            ? "bg-gray-700 border-gray-600 text-white"
                                            : "bg-gray-50 border-gray-300 text-gray-900"
                                    } focus:ring-2 focus:ring-blue-500`}
                                >
                                    <option value="2023">2023</option>
                                    <option value="2024">2024</option>
                                    <option value="2025">2025</option>
                                </select>
                            </div>

                            {/* فیلتەری دۆخ */}
                            <div className="flex flex-col">
                                <label className={`text-sm mb-1 ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                                    دۆخ
                                </label>
                                <select
                                    value={salaryFilter.status}
                                    onChange={(e) => setSalaryFilter(prev => ({...prev, status: e.target.value}))}
                                    className={`px-4 py-2 rounded-lg border ${
                                        darkMode 
                                            ? "bg-gray-700 border-gray-600 text-white"
                                            : "bg-gray-50 border-gray-300 text-gray-900"
                                    } focus:ring-2 focus:ring-blue-500`}
                                >
                                    <option value="ھەموو">ھەموو</option>
                                    <option value="دراو">دراو</option>
                                    <option value="دراو نەکراو">دراو نەکراو</option>
                                </select>
                            </div>

                            {/* دوگمەی گەڕان */}
                            <div className="hidden md:flex items-end justify-start col-span-1 sm:col-span-3 lg:col-span-1">
                                <button
                                    onClick={searchSalaries}
                                    className="w-full sm:w-auto px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center justify-center gap-2 transition"
                                >
                                    🔍 گەڕان
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ===================== PRODUCTS FILTERS ===================== */}
                    {activeTable === "products" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl border shadow-sm mb-4">
                            <div className="flex md:hidden items-end justify-start col-span-1 sm:col-span-2 lg:col-span-1">
                                <button
                                    onClick={() => fetchTableData('products')}
                                    className="w-full sm:w-auto px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium flex items-center justify-center gap-2 transition"
                                >
                                    🔍 گەڕان
                                </button>
                            </div>
                            
                            {/* فیلتەری جۆری کاڵا */}
                            <div className="flex flex-col">
                                <label className={`text-sm mb-1 ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                                    جۆری کاڵا
                                </label>
                                <select
                                    value={productTypeFilter}
                                    onChange={(e) => setProductTypeFilter(e.target.value)}
                                    className={`px-4 py-2 rounded-lg border ${
                                        darkMode 
                                            ? "bg-gray-700 border-gray-600 text-white"
                                            : "bg-gray-50 border-gray-300 text-gray-900"
                                    } focus:ring-2 focus:ring-blue-500`}
                                >
                                    <option value="ھەموو">ھەموو جۆرەکان</option>
                                    {availableProductTypes.map((type) => (
                                        <option key={type} value={type}>
                                            {type}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* فیلتەری واسڵ کراو */}
                            <div className="flex flex-col">
                                <label className={`text-sm mb-1 ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                                    واسڵ کراو
                                </label>
                                <select
                                    value={paymentTypeFilter}
                                    onChange={(e) => setPaymentTypeFilter(e.target.value)}
                                    className={`px-4 py-2 rounded-lg border ${
                                        darkMode 
                                            ? "bg-gray-700 border-gray-600 text-white"
                                            : "bg-gray-50 border-gray-300 text-gray-900"
                                    } focus:ring-2 focus:ring-blue-500`}
                                >
                                    <option value="ھەموو">ھەموو</option>
                                    <option value="واسڵ">واسڵ کراو</option>
                                    <option value="قەرز">واسڵ نەکراو</option>
                                </select>
                            </div>

                            {/* دوگمەی گەڕان */}
                            <div className="hidden md:flex items-end justify-start col-span-1 sm:col-span-2 lg:col-span-1">
                                <button
                                    onClick={() => fetchTableData('products')}
                                    className="w-full sm:w-auto px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium flex items-center justify-center gap-2 transition"
                                >
                                    🔍 گەڕان
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ===================== SEARCH BOX for OTHER TABLES ===================== */}
                    {activeTable !== "expenses" && activeTable !== "sales" && activeTable !== "products" && activeTable !== "salaries" && (
                        <div className="relative w-full sm:w-64">
                            <input
                                type="text"
                                placeholder="گەران..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className={`w-full px-4 py-2 rounded-lg border ${
                                    darkMode
                                        ? "bg-gray-700 border-gray-600 text-white"
                                        : "bg-white border-gray-300 text-gray-900"
                                } focus:ring-2 focus:ring-blue-500`}
                            />
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                🔍
                            </span>
                        </div>
                    )}

                    {/* فیلتەری مەسرەفەکان */}
                    {activeTable === 'expenses' && (
                        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl border shadow-sm mb-4">
                            <div className="flex md:hidden items-end justify-start col-span-1 sm:col-span-2 lg:col-span-1">
                                <button
                                    onClick={search}
                                    disabled={exportLoading}
                                    className={`w-full sm:w-auto px-6 py-3 rounded-lg text-white font-medium flex items-center justify-center gap-2 transition ${
                                        exportLoading 
                                            ? "bg-green-400 cursor-not-allowed opacity-50"
                                            : "bg-green-600 hover:bg-green-700"
                                    }`}
                                >
                                    {exportLoading ? "⏳" : "🔍"} گەڕان
                                </button>
                            </div>
                            
                            {/* Payment Filter */}
                            <div className="flex flex-col">
                                <label className={`text-sm mb-1 ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                                    جۆری پارەدان
                                </label>
                                <select
                                    value={expensePaymentFilter}
                                    onChange={(e) => setExpensePaymentFilter(e.target.value)}
                                    className={`px-4 py-2 rounded-lg border ${
                                        darkMode 
                                            ? "bg-gray-700 border-gray-600 text-white"
                                            : "bg-gray-50 border-gray-300 text-gray-900"
                                    } focus:ring-2 focus:ring-blue-500`}
                                >
                                    <option value="ھەموو">ھەموو جۆری پارەدان</option>
                                    <option value="واسڵ کراوە">واسڵ کراوە</option>
                                    <option value="واسڵ نەکراوە">واسڵ نەکراوە</option>
                                </select>
                            </div>

                            {/* Category Filter */}
                            <div className="flex flex-col">
                                <label className={`text-sm mb-1 ${darkMode ? "text-gray-300" : "text-gray-600"}`}>
                                    جۆرەکان
                                </label>
                                <select
                                    value={expenseCategoryFilter}
                                    onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                                    className={`px-4 py-2 rounded-lg border ${
                                        darkMode 
                                            ? "bg-gray-700 border-gray-600 text-white"
                                            : "bg-gray-50 border-gray-300 text-gray-900"
                                    } focus:ring-2 focus:ring-blue-500`}
                                >
                                    <option value="ھەموو">ھەموو جۆرەکان</option>
                                    {availableExpenseCategories.map((category) => (
                                        <option key={category} value={category}>
                                            {category}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Search Button */}
                            <div className="hidden md:flex items-end justify-start col-span-1 sm:col-span-2 lg:col-span-1">
                                <button
                                    onClick={search}
                                    disabled={exportLoading}
                                    className={`w-full sm:w-auto px-6 py-3 rounded-lg text-white font-medium flex items-center justify-center gap-2 transition ${
                                        exportLoading 
                                            ? "bg-green-400 cursor-not-allowed opacity-50"
                                            : "bg-green-600 hover:bg-green-700"
                                    }`}
                                >
                                    {exportLoading ? "⏳" : "🔍"} گەڕان
                                </button>
                            </div>
                        </div>
                    )}

                    {tableLoading ? (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto"></div>
                            <p className={`${textMuted} mt-4`}>داتاکان بار دەکرێن...</p>
                        </div>
                    ) : filteredTableData.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className={`w-full table-auto border-collapse rounded-xl shadow-lg overflow-hidden ${
                                darkMode ? "bg-gray-800 text-gray-200" : "bg-white text-gray-900"
                            }`}>
                                <thead className={darkMode ? "bg-gray-700" : "bg-gray-100"}>
                                    <tr>
                                        {getTableColumns().map((column, index) => (
                                            <th key={index} className={`px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider border-b ${
                                                darkMode ? "text-gray-300 border-gray-600" : "text-gray-600 border-gray-300"
                                            }`}>
                                                {column}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className={darkMode ? "divide-gray-700" : "divide-gray-200"}>
                                    {filteredTableData.map((item, index) => renderTableRow(item, index))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <p className={`${textMuted} text-lg`}>هیچ داتایەک نیە بەپێی فیلتەرەکان</p>
                        </div>
                    )}
                </div>
            )}

            {/* پێگەی ئامارەکان */}
            <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg p-8 border`}>
                <h3 className={`text-2xl font-bold ${textColor} mb-8 text-center`}>
                    پێگەی ئامارەکان
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-center">
                    <div className={`p-6 rounded-xl border ${
                        darkMode 
                            ? 'bg-gradient-to-br from-blue-900/50 to-blue-800/50 border-blue-700' 
                            : 'bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200'
                    }`}>
                        <div className={`text-3xl font-bold mb-2 ${
                            darkMode ? 'text-blue-400' : 'text-blue-600'
                        }`}>{formatNumber(todayData.sales)} د.</div>
                        <div className={`text-sm font-medium ${
                            darkMode ? 'text-blue-300' : 'text-blue-700'
                        }`}>کۆی فرۆش</div>
                    </div>
                    <div className={`p-6 rounded-xl border ${
                        darkMode 
                            ? 'bg-gradient-to-br from-green-900/50 to-green-800/50 border-green-700' 
                            : 'bg-gradient-to-br from-green-50 to-green-100 border-green-200'
                    }`}>
                        <div className={`text-3xl font-bold mb-2 ${
                            darkMode ? 'text-green-400' : 'text-green-600'
                        }`}>{formatNumber(todayData.settled)} د.</div>
                        <div className={`text-sm font-medium ${
                            darkMode ? 'text-green-300' : 'text-green-700'
                        }`}>واسڵ کراو</div>
                    </div>
                    <div className={`p-6 rounded-xl border ${
                        darkMode 
                            ? 'bg-gradient-to-br from-red-900/50 to-red-800/50 border-red-700' 
                            : 'bg-gradient-to-br from-red-50 to-red-100 border-red-200'
                    }`}>
                        <div className={`text-3xl font-bold mb-2 ${
                            darkMode ? 'text-red-400' : 'text-red-600'
                        }`}>{formatNumber(todayData.totalExpensesIncludingGift)} د.</div>
                        <div className={`text-sm font-medium ${
                            darkMode ? 'text-red-300' : 'text-red-700'
                        }`}>کۆی مەسرەف</div>
                    </div>
                    <div className={`p-6 rounded-xl border ${
                        darkMode 
                            ? 'bg-gradient-to-br from-orange-900/50 to-orange-800/50 border-orange-700' 
                            : 'bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200'
                    }`}>
                        <div className={`text-3xl font-bold mb-2 ${
                            darkMode ? 'text-orange-400' : 'text-orange-600'
                        }`}>{formatNumber(todayData.totalGift)} د.</div>
                        <div className={`text-sm font-medium ${
                            darkMode ? 'text-orange-300' : 'text-orange-700'
                        }`}>کۆی دیاری</div>
                    </div>
                    <div className={`p-6 rounded-xl border ${
                        darkMode 
                            ? 'bg-gradient-to-br from-indigo-900/50 to-indigo-800/50 border-indigo-700' 
                            : 'bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200'
                    }`}>
                        <div className={`text-3xl font-bold mb-2 ${
                            darkMode ? 'text-indigo-400' : 'text-indigo-600'
                        }`}>{formatNumber(salaryData.totalSalaries)} د.</div>
                        <div className={`text-sm font-medium ${
                            darkMode ? 'text-indigo-300' : 'text-indigo-700'
                        }`}>کۆی مووچە</div>
                    </div>
                    <div className={`p-6 rounded-xl border ${
                        darkMode 
                            ? 'bg-gradient-to-br from-purple-900/50 to-purple-800/50 border-purple-700' 
                            : 'bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200'
                    }`}>
                        <div className={`text-3xl font-bold mb-2 ${
                            todayData.profit >= 0 
                                ? (darkMode ? 'text-green-400' : 'text-green-600')
                                : (darkMode ? 'text-red-400' : 'text-red-600')
                        }`}>
                            {formatNumber(todayData.profit)} د.
                        </div>
                        <div className={`text-sm font-medium ${
                            darkMode ? 'text-purple-300' : 'text-purple-700'
                        }`}>قازانج/زیان</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReportLM;