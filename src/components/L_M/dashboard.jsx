import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Dashboard = () => {
    const [data, setData] = useState({
        expenses: 0,
        sales: 0,
        settled: 0,
        unsettled: 0,
        profit: 0,
        giftExpenses: 0,
        totalGift: 0,
        totalExpensesIncludingGift: 0,
        giftFromSales: 0,
        settledExpenses: 0,
        unsettledExpenses: 0,
        totalExpensesIncludingAllGift: 0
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
    const [timeRange, setTimeRange] = useState('24h');
    const [customStartDate, setCustomStartDate] = useState('');
    const [customEndDate, setCustomEndDate] = useState('');
    const [exportLoading, setExportLoading] = useState(false);
    const [previousPeriodData, setPreviousPeriodData] = useState(null);

    const [salesPaymentFilter, setSalesPaymentFilter] = useState('هەموو');
    const [salesProductFilter, setSalesProductFilter] = useState('هەموو');
    const [expensesPaymentFilter, setExpensesPaymentFilter] = useState('هەموو');
    const [expensesCategoryFilter, setExpensesCategoryFilter] = useState('هەموو');

    const API_BASE_URL = 'http://localhost:8000/api';

    useEffect(() => {
        fetchData();
    }, [timeRange, customStartDate, customEndDate]);

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add("dark");
            localStorage.setItem("darkMode", "true");
        } else {
            document.documentElement.classList.remove("dark");
            localStorage.setItem("darkMode", "false");
        }
    }, [darkMode]);

    const getDateRange = () => {
        const now = new Date();
        let startDate, endDate;

        switch (timeRange) {
            case '24h':
                endDate = new Date();
                startDate = new Date();
                startDate.setHours(startDate.getHours() - 24);
                break;
            
            case 'today':
                startDate = new Date();
                startDate.setHours(0, 0, 0, 0);
                endDate = new Date();
                break;
            
            case 'custom':
                if (customStartDate && customEndDate) {
                    startDate = new Date(customStartDate);
                    endDate = new Date(customEndDate);
                    endDate.setHours(23, 59, 59, 999);
                } else {
                    startDate = new Date();
                    startDate.setHours(0, 0, 0, 0);
                    endDate = new Date();
                }
                break;
            
            default:
                startDate = new Date();
                startDate.setHours(startDate.getHours() - 24);
                endDate = new Date();
        }

        const formatDateForAPI = (date) => {
            return date.toISOString().split('T')[0];
        };

        return {
            startDate: formatDateForAPI(startDate),
            endDate: formatDateForAPI(endDate),
            startDateTime: startDate,
            endDateTime: endDate
        };
    };

    const getPreviousPeriod = () => {
        const { startDateTime, endDateTime } = getDateRange();
        const duration = endDateTime - startDateTime;
        
        const prevStartDate = new Date(startDateTime);
        const prevEndDate = new Date(endDateTime);
        
        prevStartDate.setTime(prevStartDate.getTime() - duration);
        prevEndDate.setTime(prevEndDate.getTime() - duration);

        return {
            startDate: prevStartDate.toISOString().split('T')[0],
            endDate: prevEndDate.toISOString().split('T')[0]
        };
    };

    const fetchData = async () => {
        try {
            setLoading(true);
            
            const { startDate, endDate } = getDateRange();
            const previousPeriod = getPreviousPeriod();

            const [expensesResponse, salesResponse] = await Promise.all([
                axios.get(`${API_BASE_URL}/expenseslm`),
                axios.get(`${API_BASE_URL}/saleslm`)
            ]);

            const expensesData = expensesResponse.data?.data || [];
            const salesData = salesResponse.data?.data || [];

            const filteredExpenses = expensesData.filter(expense => {
                const expenseDate = new Date(expense.date);
                const { startDateTime, endDateTime } = getDateRange();
                return expenseDate >= startDateTime && expenseDate <= endDateTime;
            });

            const filteredSales = salesData.filter(sale => {
                const saleDate = new Date(sale.date);
                const { startDateTime, endDateTime } = getDateRange();
                return saleDate >= startDateTime && saleDate <= endDateTime;
            });

            const expensesTotal = filteredExpenses
                .reduce((sum, expense) => {
                    const amount = parseFloat(expense.amount) || 0;
                    return sum + amount;
                }, 0);

            const giftExpensesTotal = filteredExpenses
                .reduce((sum, expense) => {
                    const giftAmount = parseFloat(expense.gift || 0) || 0;
                    return sum + giftAmount;
                }, 0);

            const settledExpensesTotal = filteredExpenses
                .filter(expense => expense.payment_type === 'واسڵ کراوە')
                .reduce((sum, expense) => {
                    const amount = parseFloat(expense.amount) || 0;
                    return sum + amount;
                }, 0);

            const unsettledExpensesTotal = filteredExpenses
                .filter(expense => expense.payment_type === 'واسڵ نەکراوە')
                .reduce((sum, expense) => {
                    const amount = parseFloat(expense.amount) || 0;
                    const giftAmount = parseFloat(expense.gift || 0) || 0;
                    return sum + amount + giftAmount;
                }, 0);

            const salesTotal = filteredSales
                .reduce((sum, sale) => sum + (parseFloat(sale.total_amount/2) || 0), 0);

            const giftFromSalesTotal = filteredSales
                .reduce((sum, sale) => sum + (parseFloat(sale.gift || 0) || 0), 0);

            const totalGift = giftExpensesTotal + giftFromSalesTotal;

            const settledSalesTotal = filteredSales
                .filter(sale => sale.payment_type === 'واسڵ')
                .reduce((sum, sale) => sum + (parseFloat(sale.total_amount/2) || 0), 0);

            const unsettledSalesTotal = filteredSales
                .filter(sale => sale.payment_type === 'قەرز')
                .reduce((sum, sale) => sum + (parseFloat(sale.total_amount/2) || 0), 0);

            const totalExpensesIncludingGift = expensesTotal + giftExpensesTotal;
            
            const totalExpensesIncludingAllGift = expensesTotal + totalGift;
            
            const profit = salesTotal - totalExpensesIncludingAllGift;

            const productStatistics = calculateProductStats(filteredSales);

            setData({
                expenses: expensesTotal,
                sales: salesTotal,
                settled: settledSalesTotal,
                unsettled: unsettledSalesTotal,
                profit: profit,
                giftExpenses: giftExpensesTotal,
                giftFromSales: giftFromSalesTotal,
                totalGift: totalGift,
                totalExpensesIncludingGift: totalExpensesIncludingGift,
                totalExpensesIncludingAllGift: totalExpensesIncludingAllGift,
                settledExpenses: settledExpensesTotal,
                unsettledExpenses: unsettledExpensesTotal
            });

            setProductStats(productStatistics);

            fetchPreviousPeriodData(previousPeriod, {
                salesTotal,
                expensesTotal,
                profit,
                unsettledSalesTotal,
                filteredSales,
                totalGift,
                giftFromSalesTotal,
                giftExpensesTotal,
                totalExpensesIncludingAllGift
            });

        } catch (err) {
            setError('هەڵە لە هێنانی داتاکان: ' + err.message);
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchPreviousPeriodData = async (previousPeriod, currentData) => {
        try {
            const [expensesResponse, salesResponse] = await Promise.all([
                axios.get(`${API_BASE_URL}/expenseslm`),
                axios.get(`${API_BASE_URL}/saleslm`)
            ]);

            const expensesData = expensesResponse.data?.data || [];
            const salesData = salesResponse.data?.data || [];

            const previousExpenses = expensesData.filter(expense => {
                const expenseDate = expense.date;
                return expenseDate >= previousPeriod.startDate && expenseDate <= previousPeriod.endDate;
            });

            const previousSales = salesData.filter(sale => {
                const saleDate = sale.date;
                return saleDate >= previousPeriod.startDate && saleDate <= previousPeriod.endDate;
            });

            const previousSalesTotal = previousSales
                .reduce((sum, sale) => sum + (parseFloat(sale.total_amount/2 - (sale.gift || 0)) || 0), 0);

            const previousExpensesTotal = previousExpenses
                .reduce((sum, expense) => {
                    const amount = parseFloat(expense.amount) || 0;
                    const giftAmount = parseFloat(expense.gift || 0) || 0;
                    return sum + amount + giftAmount;
                }, 0);

            const previousGiftTotal = previousSales
                .reduce((sum, sale) => sum + (parseFloat(sale.gift || 0) || 0), 0) +
                previousExpenses
                .reduce((sum, expense) => sum + (parseFloat(expense.gift || 0) || 0), 0);
            
            const previousTotalExpensesIncludingAllGift = previousExpensesTotal + previousGiftTotal;
            
            const previousProfit = previousSalesTotal - previousTotalExpensesIncludingAllGift;

            setPreviousPeriodData({
                sales: previousSalesTotal,
                expenses: previousExpensesTotal,
                profit: previousProfit,
                gift: previousGiftTotal,
                period: previousPeriod
            });

            generateDynamicNotifications(currentData, {
                sales: previousSalesTotal,
                expenses: previousExpensesTotal,
                profit: previousProfit,
                gift: previousGiftTotal
            });

        } catch (err) {
            console.error('Error fetching previous period data:', err);
        }
    };

    const generateDynamicNotifications = (currentData, previousData) => {
        const {
            salesTotal,
            expensesTotal,
            profit,
            unsettledSalesTotal,
            filteredSales,
            totalGift,
            giftFromSalesTotal,
            giftExpensesTotal,
            totalExpensesIncludingAllGift
        } = currentData;

        const newNotifications = [];
        const currentTime = new Date().toLocaleTimeString("ar-IQ", {
            timeZone: "Asia/Baghdad",
            hour12: true,
            hour: "2-digit",
            minute: "2-digit"
        });

        if (previousData) {
            const salesChange = salesTotal - previousData.sales;
            const salesChangePercent = previousData.sales > 0 ? 
                ((salesChange / previousData.sales) * 100).toFixed(1) : salesChange > 0 ? 100 : 0;

            if (salesChange < 0) {
                newNotifications.push({
                    id: 1,
                    type: 'warning',
                    message: `💰 فرۆشتنەکان ${Math.abs(salesChange).toLocaleString()} دینار کەمترە لە ماوەی پێشوو (${Math.abs(salesChangePercent)}%)`,
                    time: currentTime,
                    priority: 'high'
                });
            } else if (salesChange > 0) {
                newNotifications.push({
                    id: 2,
                    type: 'success',
                    message: `🎉 فرۆشتنەکان ${salesChange.toLocaleString()} دینار زیاترە لە ماوەی پێشوو (+${salesChangePercent}%)`,
                    time: currentTime,
                    priority: 'medium'
                });
            }
        }

        const unsettledCount = filteredSales.filter(sale => sale.payment_type === 'قەرز').length;
        if (unsettledCount > 0) {
            newNotifications.push({
                id: 3,
                type: 'warning',
                message: `⏳ ${unsettledCount} فرۆشتنەی واسڵنەکراو هەیە بە کۆی گشتی ${unsettledSalesTotal.toLocaleString()} دینار`,
                time: currentTime,
                priority: 'high'
            });
        }

        if (profit < 0) {
            newNotifications.push({
                id: 4,
                type: 'error',
                message: `🔻 زیانی ماوەکە: ${Math.abs(profit).toLocaleString()} دینار`,
                time: currentTime,
                priority: 'high'
            });
        } else if (profit > salesTotal * 0.3) {
            newNotifications.push({
                id: 5,
                type: 'success',
                message: `💹 قازانجی ماوەکە باشە: ${profit.toLocaleString()} دینار`,
                time: currentTime,
                priority: 'medium'
            });
        }

        if (totalExpensesIncludingAllGift > salesTotal * 0.5) {
            newNotifications.push({
                id: 6,
                type: 'warning',
                message: `💸 مەسرەف زۆرە: ${totalExpensesIncludingAllGift.toLocaleString()} دینار`,
                time: currentTime,
                priority: 'medium'
            });
        }

        if (totalGift > 0) {
            newNotifications.push({
                id: 7,
                type: 'info',
                message: `🎁 کۆی دیاری: ${totalGift.toLocaleString()} دینار`,
                time: currentTime,
                priority: 'medium'
            });
        }

        if (filteredSales.length === 0) {
            newNotifications.push({
                id: 8,
                type: 'info',
                message: '📊 هیچ فرۆشتنێکی ماوەکە تۆمار نەکراوە',
                time: currentTime,
                priority: 'low'
            });
        }

        const productTypes = [...new Set(filteredSales.map(sale => sale.product_type))];
        if (productTypes.length > 3) {
            newNotifications.push({
                id: 9,
                type: 'info',
                message: `📦 فرۆشتن بۆ ${productTypes.length} جۆری جیاوازی کاڵا تۆمارکراوە`,
                time: currentTime,
                priority: 'low'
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
            const amount = parseFloat(sale.total_amount) || 0;
            const gift = parseFloat(sale.gift || 0) || 0;
            const netAmount = amount - gift;
            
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
            const { startDate, endDate, startDateTime, endDateTime } = getDateRange();

            if (tableType === 'expenses') {
                response = await axios.get(`${API_BASE_URL}/expenseslm`);
                const expensesData = response.data?.data || [];
                const filteredExpenses = expensesData.filter(expense => {
                    const expenseDate = new Date(expense.date);
                    return expenseDate >= startDateTime && expenseDate <= endDateTime;
                });
                setTableData(filteredExpenses);
            } else if (tableType === 'sales') {
                response = await axios.get(`${API_BASE_URL}/saleslm`);
                const salesData = response.data?.data || [];
                const filteredSales = salesData.filter(sale => {
                    const saleDate = new Date(sale.date);
                    return saleDate >= startDateTime && saleDate <= endDateTime;
                });
                setTableData(filteredSales);
            } else if (tableType === 'settled') {
                response = await axios.get(`${API_BASE_URL}/saleslm`);
                const salesData = response.data?.data || [];
                const settledSales = salesData.filter(sale => {
                    const saleDate = new Date(sale.date);
                    return saleDate >= startDateTime && saleDate <= endDateTime && sale.payment_type === 'واسڵ';
                });
                setTableData(settledSales);
            } else if (tableType === 'unsettled') {
                response = await axios.get(`${API_BASE_URL}/saleslm`);
                const salesData = response.data?.data || [];
                const unsettledSales = salesData.filter(sale => {
                    const saleDate = new Date(sale.date);
                    return saleDate >= startDateTime && saleDate <= endDateTime && sale.payment_type === 'قەرز';
                });
                setTableData(unsettledSales);
            } else if (tableType === 'profit') {
                const [expensesResponse, salesResponse] = await Promise.all([
                    axios.get(`${API_BASE_URL}/expenseslm`),
                    axios.get(`${API_BASE_URL}/saleslm`)
                ]);
                
                const expensesData = expensesResponse.data?.data || [];
                const salesData = salesResponse.data?.data || [];
                
                const filteredExpenses = expensesData.filter(expense => {
                    const expenseDate = new Date(expense.date);
                    return expenseDate >= startDateTime && expenseDate <= endDateTime;
                });
                const filteredSales = salesData.filter(sale => {
                    const saleDate = new Date(sale.date);
                    return saleDate >= startDateTime && saleDate <= endDateTime;
                });
                
                const profitData = filteredSales.map(sale => {
                    const saleAmount = parseFloat(sale.total_amount) || 0;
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
                setTableData(productStats);
            } else if (tableType === 'gift') {
                const [expensesResponse, salesResponse] = await Promise.all([
                    axios.get(`${API_BASE_URL}/expenseslm`),
                    axios.get(`${API_BASE_URL}/saleslm`)
                ]);
                
                const expensesData = expensesResponse.data?.data || [];
                const salesData = salesResponse.data?.data || [];
                
                const filteredExpenses = expensesData.filter(expense => {
                    const expenseDate = new Date(expense.date);
                    return expenseDate >= startDateTime && expenseDate <= endDateTime;
                });
                const filteredSales = salesData.filter(sale => {
                    const saleDate = new Date(sale.date);
                    return saleDate >= startDateTime && saleDate <= endDateTime;
                });
                
                const giftData = [
                    ...filteredExpenses.filter(expense => expense.gift > 0).map(expense => ({
                        ...expense,
                        type: 'مەسرەف',
                        source: 'خەرجی'
                    })),
                    ...filteredSales.filter(sale => sale.gift > 0).map(sale => ({
                        ...sale,
                        type: 'فرۆشتن',
                        source: 'فرۆشتن'
                    }))
                ];
                
                setTableData(giftData);
            } else if (tableType === 'total-expenses') {
                response = await axios.get(`${API_BASE_URL}/expenses`);
                const expensesData = response.data?.data || [];
                const filteredExpenses = expensesData.filter(expense => {
                    const expenseDate = new Date(expense.date);
                    return expenseDate >= startDateTime && expenseDate <= endDateTime;
                });
                
                const materialExpenses = filteredExpenses.map(expense => {
                    const amount = parseFloat(expense.amount || 0);
                    const gift = parseFloat(expense.gift || 0);
                    const total = amount + gift;
                    
                    return {
                        ...expense,
                        material_name: expense.category,
                        material_quantity: expense.quantity || 1,
                        material_unit: expense.unit,
                        material_price: amount,
                        material_gift: gift,
                        material_total: total,
                        payment_status: expense.payment_type
                    };
                });
                
                setTableData(materialExpenses);
            } else if (tableType === 'total-sales') {
                response = await axios.get(`${API_BASE_URL}/saleslm`);
                const salesData = response.data?.data || [];
                const filteredSales = salesData.filter(sale => {
                    const saleDate = new Date(sale.date);
                    return saleDate >= startDateTime && saleDate <= endDateTime;
                });
                setTableData(filteredSales);
            }

        } catch (err) {
            console.error('Error fetching table data:', err);
        } finally {
            setTableLoading(false);
        }
    };

    const getFilteredTableData = () => {
        let filteredData = tableData.filter(item => {
            if (!searchTerm) return true;
            
            const searchLower = searchTerm.toLowerCase();
            return Object.values(item).some(value => 
                String(value).toLowerCase().includes(searchLower)
            );
        });

        if (activeTable === 'total-sales' || activeTable === 'sales') {
            if (salesPaymentFilter !== 'هەموو') {
                filteredData = filteredData.filter(item => {
                    if (salesPaymentFilter === 'واسڵ کراوە') {
                        return item.payment_type === 'واسڵ';
                    } else if (salesPaymentFilter === 'واسڵ نەکراوە') {
                        return item.payment_type === 'قەرز';
                    }
                    return true;
                });
            }

            if (salesProductFilter !== 'هەموو') {
                filteredData = filteredData.filter(item => 
                    item.product_type === salesProductFilter
                );
            }
        }

        if (activeTable === 'total-expenses' || activeTable === 'expenses') {
            if (expensesPaymentFilter !== 'هەموو') {
                filteredData = filteredData.filter(item => 
                    item.payment_type === expensesPaymentFilter
                );
            }

            if (expensesCategoryFilter !== 'هەموو') {
                filteredData = filteredData.filter(item => 
                    item.category === expensesCategoryFilter
                );
            }
        }

        return filteredData;
    };

    const closeTable = () => {
        setActiveTable(null);
        setTableData([]);
        setSearchTerm('');
        setSalesPaymentFilter('هەموو');
        setSalesProductFilter('هەموو');
        setExpensesPaymentFilter('هەموو');
        setExpensesCategoryFilter('هەموو');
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
            case 'expenses': return 'مەسرەفی ماوەکە';
            case 'sales': return 'فرۆشی ماوەکە';
            case 'settled': return 'واسڵ کراوەکان';
            case 'unsettled': return 'واسڵ نەکراوەکان';
            case 'profit': return 'قازانجی ماوەکە';
            case 'products': return 'ئاماری جۆری کاڵاکان';
            case 'gift': return 'سیستەمی دیاری';
            case 'total-expenses': return 'کۆی گشتی مەسرەف - وردەکاری ماددەکان';
            case 'total-sales': return 'کۆی گشتی فرۆش';
            default: return '';
        }
    };

    const getTableColumns = () => {
        switch (activeTable) {
            case 'expenses':
                return ['جۆر', 'نرخ', 'بڕ', 'کۆمپانیا', 'جۆری پارەدان'];
            case 'total-expenses':
                return ['جۆری کاڵا', 'نرخ', 'بڕ', 'یەکە', 'دۆخی پارەدان'];
            case 'sales':
            case 'settled':
            case 'unsettled':
            case 'total-sales':
                return ['جۆری کاڵا', 'ناوی کڕیار','ژمارە موبایل ی کڕیار', 'ناوی شۆفێر','بڕ ',"جۆری کڕیار" , 'دیاری', 'نرخ',  'جۆری پارەدان'];
            case 'profit':
                return ['جۆری کاڵا', 'ناوی کڕیار', 'بڕی بنەڕەتی', 'دیاری', 'بڕی ڕاستەقینە', 'مەسرەف', 'قازانج'];
            case 'products':
                return ['جۆری کاڵا', 'ژمارەی فرۆش', 'کۆی فرۆش', 'دیاری', 'کۆی ڕاستەقینە', 'واسڵ کراو', 'واسڵ نەکراو'];
            case 'gift':
                return ['ناوی کڕیار', 'ناوی شۆفێر', 'ژمارەی مۆبایل ی کڕیار', 'ژمارەی مۆبایل ی شۆفێر','ژمارەی سەیارە', 'بڕی دیاری'];
            default:
                return [];
        }
    };

    const getSalesProductTypes = () => {
        const productTypes = [...new Set(tableData.map(item => item.product_type))].filter(Boolean);
        return ['هەموو', ...productTypes];
    };

    const getExpensesCategories = () => {
        const categories = [...new Set(tableData.map(item => item.category))].filter(Boolean);
        return ['هەموو', ...categories];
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
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{item.quantity || 1} :  {item.unit}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{item.companyName || '-'}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${
                            item.payment_type === "واسڵ کراوە" 
                                ? (darkMode ? "text-green-400" : "text-green-600")
                                : (darkMode ? "text-red-400" : "text-red-600")
                        }`}>
                            {item.payment_type === "واسڵ کراوە" ? "واسڵ کراوە" : "واسڵ نەکراوە"}
                        </td>
                    </tr>
                );
            
            case 'total-expenses':
                const materialPrice = parseFloat(item.material_price || item.amount || 0);
                const materialGift = parseFloat(item.material_gift || item.gift || 0);
                const materialQuantity = parseFloat(item.material_quantity || item.quantity || 1);
                const materialTotal = materialPrice + materialGift;
                const totalCost = materialPrice * materialQuantity;
                const totalWithGift = totalCost + materialGift;
                
                return (
                    <tr key={index} className={`border-b ${darkMode ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>
                            {item.material_name || item.category}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-blue-300' : 'text-blue-600'}`}>
                            {materialPrice.toLocaleString()} د.
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${darkMode ? 'text-green-300' : 'text-green-600'}`}>
                            {materialQuantity} 
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                            {item.material_unit || item.unit || 'دانە'}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${
                            item.payment_status === "واسڵ کراوە" || item.payment_type === "واسڵ کراوە"
                                ? (darkMode ? "text-green-400" : "text-green-600")
                                : (darkMode ? "text-red-400" : "text-red-600")
                        }`}>
                            {item.payment_status === "واسڵ کراوە" || item.payment_type === "واسڵ کراوە" ? "واسڵ کراوە" : "واسڵ نەکراوە"}
                        </td>
                    </tr>
                );

            case 'sales':
            case 'settled':
            case 'unsettled':
            case 'total-sales':
                const saleOriginalAmount = parseFloat(item.total_amount/2 || 0);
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
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${darkMode ? 'text-orange-400' : 'text-orange-600'}`}>
                            {saleGift.toLocaleString()} د.
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${darkMode ? 'text-orange-400' : 'text-orange-600'}`}>{saleNetAmount.toLocaleString()} د.</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${
                            item.payment_type === "واسڵ" 
                                ? (darkMode ? "text-green-400" : "text-green-600")
                                : (darkMode ? "text-red-400" : "text-red-600")
                        }`}>
                            {item.payment_type === "واسڵ" ? "واسڵ کراوە" : "واسڵ نەکراوە"}
                        </td>
                    </tr>
                );
            case 'profit':
                const profitOriginalAmount = parseFloat(item.original_amount || item.total_amount || 0);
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
                const productTotalSales = parseFloat(item.total_sales/2 || 0);
                const productGift = parseFloat(item.total_gift/2 || 0);
                const productNetSales = parseFloat(item.net_sales/2 || 0);
                const productSettled = parseFloat(item.settled/2 || 0);
                const productUnsettled = parseFloat(item.unsettled/2 || 0);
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
                const baseAmount = parseFloat(item.amount || item.total_amount/2 || 0);
                const giftTotal = baseAmount + giftAmount;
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
            default:
                return null;
        }
    };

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

    const filteredTableData = getFilteredTableData();

    const getDisplayTitle = () => {
        const { startDate, endDate } = getDateRange();
        switch (timeRange) {
            case '24h':
                return 'کۆتا ٢٤ کاتژمێر';
            case 'today':
                return 'ڕۆژی ئەمڕۆ';
            case 'custom':
                return `لە ${startDate} بۆ ${endDate}`;
            default:
                return 'کۆتا ٢٤ کاتژمێر';
        }
    };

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
                        onClick={fetchData}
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
            
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-4">
                <div className={`${cardBg} backdrop-blur-sm rounded-2xl p-6 shadow-lg border w-full lg:w-auto`}>
                    <h1 className={`text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2 text-center lg:text-right`}>
                        داشبۆردی فرۆشتن و مەسڕف
                    </h1>
                    <p className={`${textMuted} text-lg text-center lg:text-right`}>
                        {getDisplayTitle()}
                    </p>
                    {previousPeriodData && (
                        <div className={`mt-2 p-2 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                            <p className={`text-sm ${textMuted}`}>
                                بەراورد لەگەڵ ماوەی پێشوو: 
                                <span className={`ml-2 ${data.sales > previousPeriodData.sales ? 'text-green-500' : 'text-red-500'}`}>
                                    {data.sales > previousPeriodData.sales ? '↑' : '↓'} 
                                    {previousPeriodData.sales > 0 ? 
                                        Math.abs(((data.sales - previousPeriodData.sales) / previousPeriodData.sales * 100)).toFixed(1) + '%' 
                                        : data.sales > 0 ? '100%' : '0%'}
                                </span>
                            </p>
                        </div>
                    )}
                </div>

                <div className={`${cardBg} backdrop-blur-sm rounded-2xl p-4 shadow-lg border w-full lg:w-auto`}>
                    <label className={`block text-sm font-medium ${textMuted} mb-2`}>
                        هەڵبژاردنی ماوە:
                    </label>
                    <select
                        value={timeRange}
                        onChange={(e) => setTimeRange(e.target.value)}
                        className={`w-full px-4 py-2 rounded-lg border mb-3 ${
                            darkMode 
                                ? 'bg-gray-700 border-gray-600 text-white' 
                                : 'bg-white border-gray-300 text-gray-900'
                        } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                    >
                        <option value="24h">کۆتا ٢٤ کاتژمێر</option>
                        <option value="today">ڕۆژی ئەمڕۆ</option>
                        <option value="custom">ماوەی دیاریکراو</option>
                    </select>

                    {timeRange === 'custom' && (
                        <div className="space-y-3">
                            <div>
                                <label className={`block text-sm font-medium ${textMuted} mb-1`}>
                                    لە ڕۆژ:
                                </label>
                                <input
                                    type="date"
                                    value={customStartDate}
                                    onChange={(e) => setCustomStartDate(e.target.value)}
                                    className={`w-full px-4 py-2 rounded-lg border ${
                                        darkMode 
                                            ? 'bg-gray-700 border-gray-600 text-white' 
                                            : 'bg-white border-gray-300 text-gray-900'
                                    } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                                />
                            </div>
                            <div>
                                <label className={`block text-sm font-medium ${textMuted} mb-1`}>
                                    بۆ ڕۆژ:
                                </label>
                                <input
                                    type="date"
                                    value={customEndDate}
                                    onChange={(e) => setCustomEndDate(e.target.value)}
                                    className={`w-full px-4 py-2 rounded-lg border ${
                                        darkMode 
                                            ? 'bg-gray-700 border-gray-600 text-white' 
                                            : 'bg-white border-gray-300 text-gray-900'
                                    } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>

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

            <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-6 border`}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className={`text-2xl font-bold ${textColor}`}>
                        کۆی گشتی فرۆش
                    </h2>
                    <button 
                        onClick={() => fetchTableData('total-sales')}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                    >
                        بینین
                    </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-blue-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-blue-900' : 'bg-blue-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-blue-300' : 'text-blue-600'}`}>📈</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>کۆی گشتی فرۆش</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {data.sales.toLocaleString()} د.
                                </div>
                                {previousPeriodData && (
                                    <div className={`text-xs mt-1 ${
                                        data.sales > previousPeriodData.sales ? 'text-green-500' : 'text-red-500'
                                    }`}>
                                        {data.sales > previousPeriodData.sales ? '↑' : '↓'} 
                                        {previousPeriodData.sales > 0 ? 
                                            Math.abs(((data.sales - previousPeriodData.sales) / previousPeriodData.sales * 100)).toFixed(1) + '%' 
                                            : ''}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-green-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-green-900' : 'bg-green-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-green-300' : 'text-green-600'}`}>✅</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>واسڵ کراو</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {data.settled.toLocaleString()} د.
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-yellow-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-yellow-900' : 'bg-yellow-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-yellow-300' : 'text-yellow-600'}`}>⏳</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>واسڵ نەکراو</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {data.unsettled.toLocaleString()} د.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-6 border`}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className={`text-2xl font-bold ${textColor}`}>
                        کۆی گشتی مەسرەف
                    </h2>
                    <button 
                        onClick={() => fetchTableData('total-expenses')}
                        className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                    >
                        بینین
                    </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-red-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-red-900' : 'bg-red-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-red-300' : 'text-red-600'}`}>💰</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>کۆی گشتی مەسرەف</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {data.totalExpensesIncludingAllGift?.toLocaleString()} د.
                                </div>
                                {previousPeriodData && (
                                    <div className={`text-xs mt-1 ${
                                        data.totalExpensesIncludingAllGift > previousPeriodData.expenses ? 'text-red-500' : 'text-green-500'
                                    }`}>
                                        {data.totalExpensesIncludingAllGift > previousPeriodData.expenses ? '↑' : '↓'} 
                                        {previousPeriodData.expenses > 0 ? 
                                            Math.abs(((data.totalExpensesIncludingAllGift - previousPeriodData.expenses) / previousPeriodData.expenses * 100)).toFixed(1) + '%' 
                                            : ''}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-purple-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-purple-900' : 'bg-purple-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-purple-300' : 'text-purple-600'}`}>💸</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>مەسرەفی ئاسایی</h3>
                                <div className={`text-xl font-bold ${textColor}`}>
                                    {data.expenses.toLocaleString()} د.
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-green-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-green-900' : 'bg-green-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-green-300' : 'text-green-600'}`}>✅</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>  واسڵ کراوەکان</h3>
                                <div className={`text-xl font-bold ${darkMode ? 'text-green-400' : 'text-green-600'}`}>
                                    {data.settledExpenses?.toLocaleString()} د.
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-yellow-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-yellow-900' : 'bg-yellow-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-yellow-300' : 'text-yellow-600'}`}>⏳</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>واسڵ نەکراوەکان</h3>
                                <div className={`text-xl font-bold ${darkMode ? 'text-yellow-400' : 'text-yellow-600'}`}>
                                    {data.unsettledExpenses?.toLocaleString()} د.
                                </div>
                            </div>
                        </div>
                    </div>


                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-pink-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-pink-900' : 'bg-pink-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-pink-300' : 'text-pink-600'}`}>🎁</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>کۆی دیاری</h3>
                                <div className={`text-xl font-bold ${darkMode ? 'text-pink-400' : 'text-pink-600'}`}>
                                    {data.totalGift.toLocaleString()} د.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-8 border`}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className={`text-2xl font-bold ${textColor}`}>
                        بەشی قازانج
                    </h2>
                </div>
              
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <button 
                        className={`${darkMode ? 'bg-gray-800 hover:bg-gray-700 border-gray-600' : 'bg-white hover:bg-gray-50 border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 ${
                            data.profit >= 0 ? 'border-green-500' : 'border-red-500'
                        } hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer text-left border`}
                    >
                        <div className="flex items-center">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ml-3 ${
                                data.profit >= 0 
                                    ? (darkMode ? 'bg-green-900' : 'bg-green-100')
                                    : (darkMode ? 'bg-red-900' : 'bg-red-100')
                            }`}>
                                <span className={`text-xl ${
                                    data.profit >= 0 
                                        ? (darkMode ? 'text-green-300' : 'text-green-600')
                                        : (darkMode ? 'text-red-300' : 'text-red-600')
                                }`}>
                                    {data.profit >= 0 ? '💹' : '🔻'}
                                </span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>کۆی گشتی قازانج</h3>
                                <div className={`text-xl font-bold ${
                                    data.profit >= 0 
                                        ? (darkMode ? 'text-green-400' : 'text-green-600')
                                        : (darkMode ? 'text-red-400' : 'text-red-600')
                                }`}>
                                    {data.profit.toLocaleString()} د.
                                </div>
                                <div className={`text-xs mt-1 ${textMuted}`}>
                                    کۆی فرۆش ({data.sales.toLocaleString()} د.) - 
                                    (کۆی دیاری ({data.totalGift.toLocaleString()} د.) + 
                                    کۆی مەسرەف ({data.expenses.toLocaleString()} د.))
                                </div>
                                {previousPeriodData && (
                                    <div className={`text-xs mt-1 ${
                                        data.profit > previousPeriodData.profit ? 'text-green-500' : 'text-red-500'
                                    }`}>
                                        {data.profit > previousPeriodData.profit ? '↑' : '↓'} 
                                        {previousPeriodData.profit !== 0 ? 
                                            Math.abs(((data.profit - previousPeriodData.profit) / Math.abs(previousPeriodData.profit) * 100)).toFixed(1) + '%' 
                                            : data.profit > 0 ? '100%' : ''}
                                    </div>
                                )}
                            </div>
                        </div>
                    </button>

                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-teal-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-teal-900' : 'bg-teal-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-teal-300' : 'text-teal-600'}`}>📊</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>ڕێژەی قازانج</h3>
                                <div className={`text-xl font-bold ${
                                    data.sales > 0 
                                        ? (data.profit/data.sales * 100 >= 0 
                                            ? (darkMode ? 'text-teal-400' : 'text-teal-600')
                                            : (darkMode ? 'text-red-400' : 'text-red-600'))
                                        : (darkMode ? 'text-gray-400' : 'text-gray-600')
                                }`}>
                                    {data.sales > 0 ? ((data.profit/data.sales * 100).toFixed(1) + '%') : '0%'}
                                </div>
                                <div className={`text-xs mt-1 ${textMuted}`}>
                                    قازانج ÷ کۆی فرۆش
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className={`${darkMode ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-cyan-500 border`}>
                        <div className="flex items-center">
                            <div className={`w-12 h-12 ${darkMode ? 'bg-cyan-900' : 'bg-cyan-100'} rounded-xl flex items-center justify-center ml-3`}>
                                <span className={`text-xl ${darkMode ? 'text-cyan-300' : 'text-cyan-600'}`}>💎</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>قازانجی پاک</h3>
                                <div className={`text-xl font-bold ${
                                    (data.profit - data.unsettled) >= 0 
                                        ? (darkMode ? 'text-cyan-400' : 'text-cyan-600')
                                        : (darkMode ? 'text-red-400' : 'text-red-600')
                                }`}>
                                    {(data.profit - data.unsettled).toLocaleString()} د.
                                </div>
                                <div className={`text-xs mt-1 ${textMuted}`}>
                                    کۆی قازانج - واسڵ نەکراوەکان
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <button 
                    onClick={() => fetchTableData('products')}
                    className={`${darkMode ? 'bg-gray-800 hover:bg-gray-700 border-gray-600' : 'bg-white hover:bg-gray-50 border-gray-200'} rounded-2xl shadow-lg p-6 border-l-4 border-purple-500 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer text-left border`}
                >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center">
                            <div className={`w-14 h-14 ${darkMode ? 'bg-purple-900' : 'bg-purple-100'} rounded-xl flex items-center justify-center ml-4`}>
                                <span className={`text-2xl ${darkMode ? 'text-purple-300' : 'text-purple-600'}`}>📊</span>
                            </div>
                            <div className="flex-1">
                                <h3 className={`${textMuted} text-sm font-medium mb-1`}>ئاماری کاڵاکان</h3>
                                <div className={`text-2xl font-bold ${textColor} mb-1`}>
                                    {productStats.length} جۆر
                                </div>
                                <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>کرتە بکە بۆ بینینی وردەکاری</p>
                            </div>
                        </div>
                        <div className={`text-3xl ${darkMode ? 'text-purple-400' : 'text-purple-600'}`}>
                            →
                        </div>
                    </div>
                </button>

                <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg p-6 border`}>
                    <h3 className={`text-xl font-bold ${textColor} mb-4 text-center`}>
                        پێگەی گشتی
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div className={`p-4 rounded-xl text-center ${
                            darkMode ? 'bg-blue-900/30' : 'bg-blue-50'
                        }`}>
                            <div className={`text-lg font-bold ${darkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                                {data.sales.toLocaleString()}
                            </div>
                            <div className={`text-xs ${textMuted}`}>کۆی فرۆش</div>
                        </div>
                        <div className={`p-4 rounded-xl text-center ${
                            darkMode ? 'bg-green-900/30' : 'bg-green-50'
                        }`}>
                            <div className={`text-lg font-bold ${darkMode ? 'text-green-400' : 'text-green-600'}`}>
                                {data.settled.toLocaleString()}
                            </div>
                            <div className={`text-xs ${textMuted}`}>واسڵکراو</div>
                        </div>
                        <div className={`p-4 rounded-xl text-center ${
                            darkMode ? 'bg-red-900/30' : 'bg-red-50'
                        }`}>
                            <div className={`text-lg font-bold ${darkMode ? 'text-red-400' : 'text-red-600'}`}>
                                {data.totalExpensesIncludingAllGift?.toLocaleString()}
                            </div>
                            <div className={`text-xs ${textMuted}`}>کۆی مەسرەف+دیاری</div>
                        </div>
                        <div className={`p-4 rounded-xl text-center ${
                            darkMode ? 'bg-purple-900/30' : 'bg-purple-50'
                        }`}>
                            <div className={`text-lg font-bold ${
                                data.profit >= 0 
                                    ? (darkMode ? 'text-green-400' : 'text-green-600')
                                    : (darkMode ? 'text-red-400' : 'text-red-600')
                            }`}>
                                {data.profit.toLocaleString()}
                            </div>
                            <div className={`text-xs ${textMuted}`}>قازانج/زیان</div>
                        </div>
                    </div>
                </div>
            </div>

            {activeTable && (
                <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg p-1 mb-8 border`}>
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
                        <h3 className={`text-2xl font-bold ${textColor}`}>
                            {getTableTitle()} ({filteredTableData.length})
                        </h3>
                        
                        <div className="flex flex-col lg:flex-row gap-4 w-full lg:w-auto">
                            <button 
                                onClick={closeTable}
                                className="bg-red-500 md:hidden hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                            >
                                داخستن
                            </button>
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="گەران..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className={`w-full lg:w-64 px-4 py-2 rounded-lg border ${
                                        darkMode 
                                            ? 'bg-gray-700 border-gray-600 text-white' 
                                            : 'bg-white border-gray-300 text-gray-900'
                                    } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                                />
                                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                                    🔍
                                </span>
                            </div>

                            <button 
                                onClick={closeTable}
                                className="bg-red-500 hidden md:block hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                            >
                                داخستن
                            </button>
                        </div>
                    </div>

                    {(activeTable === 'total-sales' || activeTable === 'sales') && (
                        <div className={`mb-6 p-4 rounded-lg ${
                            darkMode ? 'bg-gray-700' : 'bg-gray-100'
                        }`}>
                            <div className="flex flex-col lg:flex-row gap-4">
                                <div className="flex-1">
                                    <label className={`block text-sm font-medium ${textMuted} mb-2`}>
                                        فیلتەری جۆری پارەدان:
                                    </label>
                                    <select
                                        value={salesPaymentFilter}
                                        onChange={(e) => setSalesPaymentFilter(e.target.value)}
                                        className={`w-full px-4 py-2 rounded-lg border ${
                                            darkMode 
                                                ? 'bg-gray-600 border-gray-500 text-white' 
                                                : 'bg-white border-gray-300 text-gray-900'
                                        } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                                    >
                                        <option value="هەموو">هەموو</option>
                                        <option value="واسڵ کراوە">واسڵ کراوە</option>
                                        <option value="واسڵ نەکراوە">واسڵ نەکراوە</option>
                                    </select>
                                </div>
                                <div className="flex-1">
                                    <label className={`block text-sm font-medium ${textMuted} mb-2`}>
                                        فیلتەری جۆری کاڵا:
                                    </label>
                                    <select
                                        value={salesProductFilter}
                                        onChange={(e) => setSalesProductFilter(e.target.value)}
                                        className={`w-full px-4 py-2 rounded-lg border ${
                                            darkMode 
                                                ? 'bg-gray-600 border-gray-500 text-white' 
                                                : 'bg-white border-gray-300 text-gray-900'
                                        } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                                    >
                                        {getSalesProductTypes().map((type, index) => (
                                            <option key={index} value={type}>{type}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {(activeTable === 'total-expenses' || activeTable === 'expenses') && (
                        <div className={`mb-6 p-4 rounded-lg ${
                            darkMode ? 'bg-gray-700' : 'bg-gray-100'
                        }`}>
                            <div className="flex flex-col lg:flex-row gap-4">
                                <div className="flex-1">
                                    <label className={`block text-sm font-medium ${textMuted} mb-2`}>
                                        فیلتەری جۆری پارەدان:
                                    </label>
                                    <select
                                        value={expensesPaymentFilter}
                                        onChange={(e) => setExpensesPaymentFilter(e.target.value)}
                                        className={`w-full px-4 py-2 rounded-lg border ${
                                            darkMode 
                                                ? 'bg-gray-600 border-gray-500 text-white' 
                                                : 'bg-white border-gray-300 text-gray-900'
                                        } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                                    >
                                        <option value="هەموو">هەموو</option>
                                        <option value="واسڵ کراوە">واسڵ کراوە</option>
                                        <option value="واسڵ نەکراوە">واسڵ نەکراوە</option>
                                    </select>
                                </div>
                                <div className="flex-1">
                                    <label className={`block text-sm font-medium ${textMuted} mb-2`}>
                                        فیلتەری جۆری مەسرەف:
                                    </label>
                                    <select
                                        value={expensesCategoryFilter}
                                        onChange={(e) => setExpensesCategoryFilter(e.target.value)}
                                        className={`w-full px-4 py-2 rounded-lg border ${
                                            darkMode 
                                                ? 'bg-gray-600 border-gray-500 text-white' 
                                                : 'bg-white border-gray-300 text-gray-900'
                                        } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                                    >
                                        {getExpensesCategories().map((category, index) => (
                                            <option key={index} value={category}>{category}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {tableLoading ? (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto"></div>
                            <p className={`${textMuted} mt-4`}>داتاکان بار دەکرێن...</p>
                        </div>
                    ) : filteredTableData.length > 0 ? (
                        <div className="w-full overflow-x-auto mt-4">
                            <table
                                className={`w-full table-auto border-collapse rounded-xl shadow-lg overflow-hidden ${
                                    darkMode ? "bg-gray-800 text-gray-200" : "bg-white text-gray-900"
                                }`}
                            >
                                <thead className={darkMode ? "bg-gray-700" : "bg-gray-100"}>
                                    <tr>
                                        {getTableColumns().map((column, index) => (
                                            <th
                                                key={index}
                                                className={`px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider border-b ${
                                                    darkMode
                                                        ? "text-gray-300 border-gray-600"
                                                        : "text-gray-600 border-gray-300"
                                                }`}
                                            >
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
                            <p className={`${textMuted} text-lg`}>هیچ داتایەک نیە بۆ ئەم ماوەیە</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Dashboard;