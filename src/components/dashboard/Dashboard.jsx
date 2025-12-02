import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Dashboard24 = () => {
    const [dashboardData, setDashboardData] = useState({
        last24Hours: {
            sales: 0,
            expenses: 0,
            profit: 0,
            settled: 0,
            unsettled: 0,
            gift: 0,
            salary: 0,
            transactions: 0
        },
        previous24Hours: {
            sales: 0,
            expenses: 0,
            profit: 0
        },
        hourlyData: [],
        topProducts: [],
        topCustomers: [],
        recentTransactions: [],
        hourlyStats: {
            peakHour: null,
            lowestHour: null,
            averageTransaction: 0
        }
    });
    
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [darkMode, setDarkMode] = useState(() => {
        const savedMode = localStorage.getItem("darkMode");
        return savedMode === "true";
    });
    const [timeRange, setTimeRange] = useState('24h'); // 24h, 12h, 6h, today
    const [activeChart, setActiveChart] = useState('sales'); // sales, expenses, profit
    const [realtimeUpdates, setRealtimeUpdates] = useState(true);
    
    const API_BASE_URL = 'http://localhost:8000/api';

    // Helper function to format numbers
    const formatNumber = (value) => {
        if (value === undefined || value === null || isNaN(value)) return '0';
        return parseFloat(value).toLocaleString();
    };

    // Helper function to calculate percentage change
    const calculatePercentageChange = (current, previous) => {
        if (previous === 0) return current > 0 ? 100 : 0;
        return ((current - previous) / previous * 100).toFixed(1);
    };

    // Get date ranges for time filters
    const getDateRanges = () => {
        const now = new Date();
        const ranges = {
            '24h': {
                start: new Date(now.getTime() - 24 * 60 * 60 * 1000),
                end: now
            },
            '12h': {
                start: new Date(now.getTime() - 12 * 60 * 60 * 1000),
                end: now
            },
            '6h': {
                start: new Date(now.getTime() - 6 * 60 * 60 * 1000),
                end: now
            },
            'today': {
                start: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
                end: now
            }
        };
        return ranges[timeRange];
    };

    // Get previous period for comparison
    const getPreviousPeriod = () => {
        const now = new Date();
        const ranges = {
            '24h': {
                start: new Date(now.getTime() - 48 * 60 * 60 * 1000),
                end: new Date(now.getTime() - 24 * 60 * 60 * 1000)
            },
            '12h': {
                start: new Date(now.getTime() - 24 * 60 * 60 * 1000),
                end: new Date(now.getTime() - 12 * 60 * 60 * 1000)
            },
            '6h': {
                start: new Date(now.getTime() - 12 * 60 * 60 * 1000),
                end: new Date(now.getTime() - 6 * 60 * 60 * 1000)
            },
            'today': {
                start: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
                end: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59)
            }
        };
        return ranges[timeRange];
    };

    // Format date to MySQL format
    const formatDateForAPI = (date) => {
        return date.toISOString().slice(0, 19).replace('T', ' ');
    };

    // Calculate hourly data
    const calculateHourlyData = (sales, expenses) => {
        const hours = Array.from({ length: 24 }, (_, i) => i);
        
        const hourlySales = hours.map(hour => {
            const hourStart = new Date();
            hourStart.setHours(hour, 0, 0, 0);
            const hourEnd = new Date();
            hourEnd.setHours(hour, 59, 59, 999);
            
            const salesInHour = sales.filter(sale => {
                const saleDate = new Date(sale.created_at || sale.date);
                return saleDate >= hourStart && saleDate <= hourEnd;
            });
            
            const totalSales = salesInHour.reduce((sum, sale) => 
                sum + (parseFloat(sale.total_amount) / 2 || 0), 0);
                
            const totalTransactions = salesInHour.length;
            
            return {
                hour: `${hour}:00`,
                sales: totalSales,
                expenses: 0, // We'll calculate this separately
                profit: totalSales,
                transactions: totalTransactions
            };
        });

        // Calculate expenses by hour
        const hourlyExpenses = hours.map(hour => {
            const hourStart = new Date();
            hourStart.setHours(hour, 0, 0, 0);
            const hourEnd = new Date();
            hourEnd.setHours(hour, 59, 59, 999);
            
            const expensesInHour = expenses.filter(expense => {
                const expenseDate = new Date(expense.created_at || expense.date);
                return expenseDate >= hourStart && expenseDate <= hourEnd;
            });
            
            const totalExpenses = expensesInHour.reduce((sum, expense) => 
                sum + (parseFloat(expense.amount) || 0), 0);
                
            return totalExpenses;
        });

        // Combine sales and expenses for profit calculation
        const hourlyCombined = hourlySales.map((hourData, index) => ({
            ...hourData,
            expenses: hourlyExpenses[index],
            profit: hourData.sales - hourlyExpenses[index]
        }));

        // Find peak and lowest hours
        const peakHour = hourlyCombined.reduce((max, hour) => 
            hour.sales > max.sales ? hour : max, hourlyCombined[0]);
            
        const lowestHour = hourlyCombined.reduce((min, hour) => 
            hour.sales < min.sales ? hour : min, hourlyCombined[0]);

        // Calculate average transaction value
        const totalTransactions = hourlyCombined.reduce((sum, hour) => 
            sum + hour.transactions, 0);
        const totalSales = hourlyCombined.reduce((sum, hour) => 
            sum + hour.sales, 0);
        const averageTransaction = totalTransactions > 0 ? totalSales / totalTransactions : 0;

        return {
            hourlyData: hourlyCombined,
            peakHour,
            lowestHour,
            averageTransaction
        };
    };

    // Calculate top products
    const calculateTopProducts = (salesData) => {
        const productStats = {};
        
        salesData.forEach(sale => {
            const productType = sale.product_type || 'نادیار';
            const amount = parseFloat(sale.total_amount) / 2 || 0;
            
            if (!productStats[productType]) {
                productStats[productType] = {
                    product_type: productType,
                    total_sales: 0,
                    count: 0,
                    avg_amount: 0
                };
            }
            
            productStats[productType].total_sales += amount;
            productStats[productType].count += 1;
        });
        
        // Calculate averages and sort
        Object.keys(productStats).forEach(product => {
            productStats[product].avg_amount = 
                productStats[product].total_sales / productStats[product].count;
        });
        
        return Object.values(productStats)
            .sort((a, b) => b.total_sales - a.total_sales)
            .slice(0, 5);
    };

    // Calculate top customers
    const calculateTopCustomers = (salesData) => {
        const customerStats = {};
        
        salesData.forEach(sale => {
            const customerName = sale.customer_name || 'نادیار';
            const amount = parseFloat(sale.total_amount) / 2 || 0;
            
            if (!customerStats[customerName]) {
                customerStats[customerName] = {
                    customer_name: customerName,
                    total_purchases: 0,
                    count: 0,
                    last_purchase: sale.created_at || sale.date
                };
            }
            
            customerStats[customerName].total_purchases += amount;
            customerStats[customerName].count += 1;
        });
        
        return Object.values(customerStats)
            .sort((a, b) => b.total_purchases - a.total_purchases)
            .slice(0, 5);
    };

    // Fetch dashboard data
    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            
            const currentRange = getDateRanges();
            const previousRange = getPreviousPeriod();
            
            // Format dates for API
            const currentStart = formatDateForAPI(currentRange.start);
            const currentEnd = formatDateForAPI(currentRange.end);
            const previousStart = formatDateForAPI(previousRange.start);
            const previousEnd = formatDateForAPI(previousRange.end);
            
            // Fetch current period data
            const [currentSales, currentExpenses, currentSalaries] = await Promise.all([
                axios.get(`${API_BASE_URL}/sales?start_date=${currentStart}&end_date=${currentEnd}`),
                axios.get(`${API_BASE_URL}/expenses?start_date=${currentStart}&end_date=${currentEnd}`),
                axios.get(`${API_BASE_URL}/salary_statistics?start_date=${currentStart}&end_date=${currentEnd}`)
            ]);
            
            // Fetch previous period data for comparison
            const [previousSales, previousExpenses] = await Promise.all([
                axios.get(`${API_BASE_URL}/sales?start_date=${previousStart}&end_date=${previousEnd}`),
                axios.get(`${API_BASE_URL}/expenses?start_date=${previousStart}&end_date=${previousEnd}`)
            ]);
            
            const salesData = currentSales.data?.data || [];
            const expensesData = currentExpenses.data?.data || [];
            const salariesData = currentSalaries.data?.data || [];
            const prevSalesData = previousSales.data?.data || [];
            const prevExpensesData = previousExpenses.data?.data || [];
            
            // Calculate totals for current period
            const totalSales = salesData.reduce((sum, sale) => 
                sum + (parseFloat(sale.total_amount) / 2 || 0), 0);
                
            const totalExpenses = expensesData.reduce((sum, expense) => 
                sum + (parseFloat(expense.amount) || 0) + (parseFloat(expense.gift || 0) || 0), 0);
                
            const totalSalaries = salariesData
                .filter(salary => salary.salary_received == 1)
                .reduce((sum, salary) => sum + (parseFloat(salary.salary) || 0), 0);
                
            const settledSales = salesData
                .filter(sale => sale.payment_type === 'واسڵ')
                .reduce((sum, sale) => sum + (parseFloat(sale.total_amount) / 2 || 0), 0);
                
            const unsettledSales = salesData
                .filter(sale => sale.payment_type === 'قەرز')
                .reduce((sum, sale) => sum + (parseFloat(sale.total_amount) / 2 || 0), 0);
                
            const totalGift = salesData.reduce((sum, sale) => 
                sum + (parseFloat(sale.gift || 0) || 0), 0) +
                expensesData.reduce((sum, expense) => 
                    sum + (parseFloat(expense.gift || 0) || 0), 0);
                    
            const totalProfit = totalSales - totalExpenses - totalSalaries;
            
            // Calculate totals for previous period
            const prevTotalSales = prevSalesData.reduce((sum, sale) => 
                sum + (parseFloat(sale.total_amount) / 2 || 0), 0);
                
            const prevTotalExpenses = prevExpensesData.reduce((sum, expense) => 
                sum + (parseFloat(expense.amount) || 0) + (parseFloat(expense.gift || 0) || 0), 0);
                
            const prevTotalProfit = prevTotalSales - prevTotalExpenses;
            
            // Calculate hourly data
            const hourlyStats = calculateHourlyData(salesData, expensesData);
            
            // Calculate top products and customers
            const topProducts = calculateTopProducts(salesData);
            const topCustomers = calculateTopCustomers(salesData);
            
            // Get recent transactions (last 10)
            const recentTransactions = salesData
                .sort((a, b) => new Date(b.created_at || b.date) - new Date(a.created_at || a.date))
                .slice(0, 10)
                .map(sale => ({
                    id: sale.id,
                    customer: sale.customer_name || 'نادیار',
                    amount: parseFloat(sale.total_amount) / 2 || 0,
                    type: sale.payment_type === 'واسڵ' ? 'واسڵ' : 'قەرز',
                    time: new Date(sale.created_at || sale.date).toLocaleTimeString('ar-IQ', {
                        hour: '2-digit',
                        minute: '2-digit'
                    }),
                    product: sale.product_type || 'نادیار'
                }));
            
            setDashboardData({
                last24Hours: {
                    sales: totalSales,
                    expenses: totalExpenses,
                    profit: totalProfit,
                    settled: settledSales,
                    unsettled: unsettledSales,
                    gift: totalGift,
                    salary: totalSalaries,
                    transactions: salesData.length
                },
                previous24Hours: {
                    sales: prevTotalSales,
                    expenses: prevTotalExpenses,
                    profit: prevTotalProfit
                },
                hourlyData: hourlyStats.hourlyData,
                topProducts,
                topCustomers,
                recentTransactions,
                hourlyStats: {
                    peakHour: hourlyStats.peakHour,
                    lowestHour: hourlyStats.lowestHour,
                    averageTransaction: hourlyStats.averageTransaction
                }
            });
            
        } catch (err) {
            setError('هەڵە لە هێنانی داتاکان: ' + err.message);
            console.error('Error fetching dashboard data:', err);
        } finally {
            setLoading(false);
        }
    };

    // Set up real-time updates
    useEffect(() => {
        fetchDashboardData();
        
        if (realtimeUpdates) {
            const interval = setInterval(fetchDashboardData, 60000); // Update every minute
            return () => clearInterval(interval);
        }
    }, [timeRange, realtimeUpdates]);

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

    // Render metric card with trend indicator
    const renderMetricCard = (title, value, previousValue, icon, color) => {
        const change = calculatePercentageChange(value, previousValue);
        const isPositive = change >= 0;
        
        return (
            <div className={`${cardBg} rounded-2xl shadow-lg p-6 border`}>
                <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        darkMode ? `bg-${color}-900/30` : `bg-${color}-100`
                    }`}>
                        <span className={`text-xl ${
                            darkMode ? `text-${color}-400` : `text-${color}-600`
                        }`}>{icon}</span>
                    </div>
                    <div className={`text-sm px-3 py-1 rounded-full ${
                        isPositive 
                            ? (darkMode ? 'bg-green-900/30 text-green-400' : 'bg-green-100 text-green-600')
                            : (darkMode ? 'bg-red-900/30 text-red-400' : 'bg-red-100 text-red-600')
                    }`}>
                        {isPositive ? '↑' : '↓'} {Math.abs(change)}%
                    </div>
                </div>
                <div className="mb-1">
                    <h3 className={`${textMuted} text-sm font-medium`}>{title}</h3>
                    <div className={`text-2xl font-bold ${textColor}`}>
                        {formatNumber(value)} د.
                    </div>
                </div>
                <div className={`text-xs ${textMuted}`}>
                    بەراورد بە ماوەی پێشوو: {formatNumber(previousValue)} د.
                </div>
            </div>
        );
    };

    // Render hourly chart
    const renderHourlyChart = () => {
        const data = dashboardData.hourlyData;
        
        if (data.length === 0) return null;
        
        const maxValue = Math.max(...data.map(d => 
            activeChart === 'sales' ? d.sales : 
            activeChart === 'expenses' ? d.expenses : 
            d.profit
        ));
        
        return (
            <div className={`${cardBg} rounded-2xl shadow-lg p-6 border`}>
                <div className="flex justify-between items-center mb-6">
                    <h3 className={`text-xl font-bold ${textColor}`}>بارکردن بەپێی کاتژمێر</h3>
                    <div className="flex space-x-2 space-x-reverse">
                        {['sales', 'expenses', 'profit'].map(chart => (
                            <button
                                key={chart}
                                onClick={() => setActiveChart(chart)}
                                className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                                    activeChart === chart
                                        ? darkMode 
                                            ? 'bg-blue-600 text-white' 
                                            : 'bg-blue-100 text-blue-600'
                                        : darkMode
                                            ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                            >
                                {chart === 'sales' ? 'فرۆشتن' : 
                                 chart === 'expenses' ? 'مەسرەف' : 
                                 'قازانج'}
                            </button>
                        ))}
                    </div>
                </div>
                
                <div className="h-64 flex items-end space-x-1 space-x-reverse">
                    {data.map((hour, index) => {
                        const value = hour[activeChart];
                        const height = maxValue > 0 ? (value / maxValue * 100) : 0;
                        const colors = {
                            sales: darkMode ? 'bg-blue-500' : 'bg-blue-400',
                            expenses: darkMode ? 'bg-red-500' : 'bg-red-400',
                            profit: darkMode ? 'bg-green-500' : 'bg-green-400'
                        };
                        
                        return (
                            <div key={index} className="flex flex-col items-center flex-1">
                                <div 
                                    className={`${colors[activeChart]} rounded-t-lg w-full transition-all duration-300 hover:opacity-90`}
                                    style={{ height: `${height}%` }}
                                    title={`${hour.hour}: ${formatNumber(value)} د.`}
                                />
                                <div className={`text-xs mt-2 ${textMuted} transform -rotate-45 origin-top-left`}>
                                    {hour.hour}
                                </div>
                            </div>
                        );
                    })}
                </div>
                
                {/* Peak and lowest hour info */}
                {dashboardData.hourlyStats.peakHour && (
                    <div className="grid grid-cols-2 gap-4 mt-6">
                        <div className={`p-3 rounded-lg ${
                            darkMode ? 'bg-green-900/30 border-green-700' : 'bg-green-50 border-green-200'
                        } border`}>
                            <div className="flex items-center">
                                <span className="text-lg mr-2">📈</span>
                                <div>
                                    <div className={`text-sm font-medium ${darkMode ? 'text-green-300' : 'text-green-700'}`}>
                                        کاتژمێری پیک
                                    </div>
                                    <div className={`text-xs ${darkMode ? 'text-green-400' : 'text-green-600'}`}>
                                        {dashboardData.hourlyStats.peakHour.hour} - {formatNumber(dashboardData.hourlyStats.peakHour.sales)} د.
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className={`p-3 rounded-lg ${
                            darkMode ? 'bg-yellow-900/30 border-yellow-700' : 'bg-yellow-50 border-yellow-200'
                        } border`}>
                            <div className="flex items-center">
                                <span className="text-lg mr-2">📉</span>
                                <div>
                                    <div className={`text-sm font-medium ${darkMode ? 'text-yellow-300' : 'text-yellow-700'}`}>
                                        کاتژمێری نزمترین
                                    </div>
                                    <div className={`text-xs ${darkMode ? 'text-yellow-400' : 'text-yellow-600'}`}>
                                        {dashboardData.hourlyStats.lowestHour.hour} - {formatNumber(dashboardData.hourlyStats.lowestHour.sales)} د.
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    // Render top products table
    const renderTopProducts = () => {
        return (
            <div className={`${cardBg} rounded-2xl shadow-lg p-6 border`}>
                <h3 className={`text-xl font-bold ${textColor} mb-6`}>باشترین کاڵاکان</h3>
                <div className="space-y-4">
                    {dashboardData.topProducts.map((product, index) => (
                        <div key={index} className="flex items-center justify-between">
                            <div className="flex items-center">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center mr-3 ${
                                    darkMode ? 'bg-gray-700' : 'bg-gray-100'
                                }`}>
                                    <span className={`${index < 3 ? 'text-yellow-500' : textMuted}`}>
                                        #{index + 1}
                                    </span>
                                </div>
                                <div>
                                    <div className={`font-medium ${textColor}`}>
                                        {product.product_type}
                                    </div>
                                    <div className={`text-xs ${textMuted}`}>
                                        {product.count} فرۆش
                                    </div>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className={`font-bold ${textColor}`}>
                                    {formatNumber(product.total_sales)} د.
                                </div>
                                <div className={`text-xs ${textMuted}`}>
                                    نێونج: {formatNumber(product.avg_amount)} د.
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    // Render top customers table
    const renderTopCustomers = () => {
        return (
            <div className={`${cardBg} rounded-2xl shadow-lg p-6 border`}>
                <h3 className={`text-xl font-bold ${textColor} mb-6`}>باشترین کڕیاران</h3>
                <div className="space-y-4">
                    {dashboardData.topCustomers.map((customer, index) => (
                        <div key={index} className="flex items-center justify-between">
                            <div className="flex items-center">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 ${
                                    darkMode ? 'bg-gray-700' : 'bg-gray-100'
                                }`}>
                                    <span className={textMuted}>
                                        {customer.customer_name.charAt(0)}
                                    </span>
                                </div>
                                <div>
                                    <div className={`font-medium ${textColor}`}>
                                        {customer.customer_name}
                                    </div>
                                    <div className={`text-xs ${textMuted}`}>
                                        {customer.count} داواکاری
                                    </div>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className={`font-bold ${textColor}`}>
                                    {formatNumber(customer.total_purchases)} د.
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    // Render recent transactions
    const renderRecentTransactions = () => {
        return (
            <div className={`${cardBg} rounded-2xl shadow-lg p-6 border`}>
                <div className="flex justify-between items-center mb-6">
                    <h3 className={`text-xl font-bold ${textColor}`}>داواکاریەکانی دوایی</h3>
                    <span className={`text-sm ${textMuted}`}>
                        {dashboardData.recentTransactions.length} داواکاری
                    </span>
                </div>
                <div className="space-y-4">
                    {dashboardData.recentTransactions.map((transaction, index) => (
                        <div key={index} className="flex items-center justify-between p-3 rounded-lg hover:bg-opacity-50 transition-colors"
                            style={{
                                backgroundColor: darkMode ? 'rgba(55, 65, 81, 0.3)' : 'rgba(243, 244, 246, 0.5)'
                            }}>
                            <div className="flex items-center">
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mr-3 ${
                                    transaction.type === 'واسڵ' 
                                        ? (darkMode ? 'bg-green-900/30' : 'bg-green-100')
                                        : (darkMode ? 'bg-yellow-900/30' : 'bg-yellow-100')
                                }`}>
                                    <span className={
                                        transaction.type === 'واسڵ' 
                                            ? (darkMode ? 'text-green-400' : 'text-green-600')
                                            : (darkMode ? 'text-yellow-400' : 'text-yellow-600')
                                    }>
                                        {transaction.type === 'واسڵ' ? '✅' : '⏳'}
                                    </span>
                                </div>
                                <div>
                                    <div className={`font-medium ${textColor}`}>
                                        {transaction.customer}
                                    </div>
                                    <div className={`text-xs ${textMuted}`}>
                                        {transaction.product} • {transaction.time}
                                    </div>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className={`font-bold ${textColor}`}>
                                    {formatNumber(transaction.amount)} د.
                                </div>
                                <div className={`text-xs ${
                                    transaction.type === 'واسڵ' 
                                        ? (darkMode ? 'text-green-400' : 'text-green-600')
                                        : (darkMode ? 'text-yellow-400' : 'text-yellow-600')
                                }`}>
                                    {transaction.type}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    // Render performance stats
    const renderPerformanceStats = () => {
        const stats = dashboardData.last24Hours;
        
        return (
            <div className={`${cardBg} rounded-2xl shadow-lg p-6 border`}>
                <h3 className={`text-xl font-bold ${textColor} mb-6`}>ئاماری کارایی</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div className={`p-4 rounded-lg ${
                        darkMode ? 'bg-blue-900/30 border-blue-700' : 'bg-blue-50 border-blue-200'
                    } border`}>
                        <div className="flex items-center justify-between">
                            <span className={`text-sm font-medium ${
                                darkMode ? 'text-blue-300' : 'text-blue-700'
                            }`}>تێکڕای داواکاری</span>
                            <span className="text-lg">💰</span>
                        </div>
                        <div className={`text-2xl font-bold mt-2 ${
                            darkMode ? 'text-blue-400' : 'text-blue-600'
                        }`}>
                            {stats.transactions > 0 ? formatNumber(stats.sales / stats.transactions) : 0} د.
                        </div>
                        <div className={`text-xs mt-1 ${darkMode ? 'text-blue-300' : 'text-blue-500'}`}>
                            لە {stats.transactions} داواکاری
                        </div>
                    </div>
                    
                    <div className={`p-4 rounded-lg ${
                        darkMode ? 'bg-green-900/30 border-green-700' : 'bg-green-50 border-green-200'
                    } border`}>
                        <div className="flex items-center justify-between">
                            <span className={`text-sm font-medium ${
                                darkMode ? 'text-green-300' : 'text-green-700'
                            }`}>ڕێژەی واسڵ کراو</span>
                            <span className="text-lg">✅</span>
                        </div>
                        <div className={`text-2xl font-bold mt-2 ${
                            stats.sales > 0 ? (darkMode ? 'text-green-400' : 'text-green-600') : (darkMode ? 'text-gray-400' : 'text-gray-600')
                        }`}>
                            {stats.sales > 0 ? ((stats.settled / stats.sales * 100).toFixed(1) + '%') : '0%'}
                        </div>
                        <div className={`text-xs mt-1 ${darkMode ? 'text-green-300' : 'text-green-500'}`}>
                            {formatNumber(stats.settled)} د. لە کۆی {formatNumber(stats.sales)} د.
                        </div>
                    </div>
                    
                    <div className={`p-4 rounded-lg ${
                        darkMode ? 'bg-purple-900/30 border-purple-700' : 'bg-purple-50 border-purple-200'
                    } border`}>
                        <div className="flex items-center justify-between">
                            <span className={`text-sm font-medium ${
                                darkMode ? 'text-purple-300' : 'text-purple-700'
                            }`}>ڕێژەی قازانج</span>
                            <span className="text-lg">💹</span>
                        </div>
                        <div className={`text-2xl font-bold mt-2 ${
                            stats.sales > 0 && stats.profit >= 0 
                                ? (darkMode ? 'text-purple-400' : 'text-purple-600')
                                : (darkMode ? 'text-red-400' : 'text-red-600')
                        }`}>
                            {stats.sales > 0 ? ((stats.profit / stats.sales * 100).toFixed(1) + '%') : '0%'}
                        </div>
                        <div className={`text-xs mt-1 ${darkMode ? 'text-purple-300' : 'text-purple-500'}`}>
                            {stats.profit >= 0 ? 'قازانج' : 'زیان'}
                        </div>
                    </div>
                    
                    <div className={`p-4 rounded-lg ${
                        darkMode ? 'bg-orange-900/30 border-orange-700' : 'bg-orange-50 border-orange-200'
                    } border`}>
                        <div className="flex items-center justify-between">
                            <span className={`text-sm font-medium ${
                                darkMode ? 'text-orange-300' : 'text-orange-700'
                            }`}>نێونجی کات</span>
                            <span className="text-lg">⏰</span>
                        </div>
                        <div className={`text-2xl font-bold mt-2 ${
                            darkMode ? 'text-orange-400' : 'text-orange-600'
                        }`}>
                            {dashboardData.recentTransactions.length > 0 
                                ? Math.round(60 / dashboardData.recentTransactions.length) 
                                : 0} خولەک
                        </div>
                        <div className={`text-xs mt-1 ${darkMode ? 'text-orange-300' : 'text-orange-500'}`}>
                            بۆ هەر داواکاریەک
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className={`min-h-screen bg-gradient-to-br ${bgGradient} flex items-center justify-center p-6 pt-[6em] mr-0 lg:mr-64`}>
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto"></div>
                    <p className={`${textMuted} mt-4`}>داشبۆرد بار دەکرێت...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={`min-h-screen bg-gradient-to-br ${bgGradient} flex flex-col items-center justify-center p-6 pt-[6em] mr-0 lg:mr-64`}>
                <div className={`${cardBg} rounded-2xl shadow-xl p-8 max-w-md w-full border-l-4 border-red-500`}>
                    <div className="text-center mb-6">
                        <div className={`w-16 h-16 ${darkMode ? 'bg-red-900' : 'bg-red-100'} rounded-full flex items-center justify-center mx-auto mb-4`}>
                            <span className="text-2xl">⚠️</span>
                        </div>
                        <h3 className={`text-xl font-bold ${textColor} mb-2`}>هەڵە!</h3>
                        <p className={textMuted}>{error}</p>
                    </div>
                    <button 
                        onClick={fetchDashboardData}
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
            {/* Header */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-4">
                <div className={`${cardBg} backdrop-blur-sm rounded-2xl p-6 shadow-lg border w-full lg:w-auto`}>
                    <h1 className={`text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2 text-center lg:text-right`}>
                        داشبۆردی ٢٤ کاتژمێر
                    </h1>
                    <p className={`${textMuted} text-lg text-center lg:text-right`}>
                        {timeRange === '24h' && '٢٤ کاتژمێری ڕابردوو'}
                        {timeRange === '12h' && '١٢ کاتژمێری ڕابردوو'}
                        {timeRange === '6h' && '٦ کاتژمێری ڕابردوو'}
                        {timeRange === 'today' && 'ڕۆژی ئەمڕۆ'}
                    </p>
                </div>

                {/* Controls */}
                <div className="flex flex-col lg:flex-row gap-4 w-full lg:w-auto">
                    {/* Time Range Selector */}
                    <div className={`${cardBg} backdrop-blur-sm rounded-2xl p-4 shadow-lg border`}>
                        <label className={`block text-sm font-medium ${textMuted} mb-2`}>
                            ماوەی کات:
                        </label>
                        <div className="flex gap-2">
                            {['24h', '12h', '6h', 'today'].map(range => (
                                <button
                                    key={range}
                                    onClick={() => setTimeRange(range)}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                                        timeRange === range
                                            ? darkMode 
                                                ? 'bg-blue-600 text-white' 
                                                : 'bg-blue-100 text-blue-600'
                                            : darkMode
                                                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                    }`}
                                >
                                    {range === '24h' ? '٢٤ کاتژمێر' :
                                     range === '12h' ? '١٢ کاتژمێر' :
                                     range === '6h' ? '٦ کاتژمێر' : 'ئەمڕۆ'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Real-time Toggle */}
                    <div className={`${cardBg} backdrop-blur-sm rounded-2xl p-4 shadow-lg border`}>
                        <label className={`block text-sm font-medium ${textMuted} mb-2`}>
                            نوێکردنەوەی ڕاستەقینە:
                        </label>
                        <button
                            onClick={() => setRealtimeUpdates(!realtimeUpdates)}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                                realtimeUpdates
                                    ? darkMode 
                                        ? 'bg-green-600 text-white' 
                                        : 'bg-green-100 text-green-600'
                                    : darkMode
                                        ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                        >
                            {realtimeUpdates ? 'چالاکە ✅' : 'ناچالاکە ❌'}
                        </button>
                    </div>

                    {/* Refresh Button */}
                    <div className={`${cardBg} backdrop-blur-sm rounded-2xl p-4 shadow-lg border flex items-end`}>
                        <button
                            onClick={fetchDashboardData}
                            className={`px-4 py-2 rounded-lg ${
                                darkMode 
                                    ? 'bg-blue-600 hover:bg-blue-700' 
                                    : 'bg-blue-500 hover:bg-blue-600'
                            } text-white font-medium transition-colors`}
                        >
                            نوێکردنەوە 🔄
                        </button>
                    </div>
                </div>
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {renderMetricCard(
                    'کۆی فرۆش',
                    dashboardData.last24Hours.sales,
                    dashboardData.previous24Hours.sales,
                    '📈',
                    'blue'
                )}
                
                {renderMetricCard(
                    'کۆی مەسرەف',
                    dashboardData.last24Hours.expenses,
                    dashboardData.previous24Hours.expenses,
                    '💰',
                    'red'
                )}
                
                {renderMetricCard(
                    'کۆی قازانج',
                    dashboardData.last24Hours.profit,
                    dashboardData.previous24Hours.profit,
                    '💹',
                    'green'
                )}
                
                <div className={`${cardBg} rounded-2xl shadow-lg p-6 border`}>
                    <div className="flex items-center justify-between mb-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                            darkMode ? 'bg-purple-900/30' : 'bg-purple-100'
                        }`}>
                            <span className={`text-xl ${
                                darkMode ? 'text-purple-400' : 'text-purple-600'
                            }`}>📊</span>
                        </div>
                    </div>
                    <div className="mb-1">
                        <h3 className={`${textMuted} text-sm font-medium`}>ژمارەی داواکاریەکان</h3>
                        <div className={`text-2xl font-bold ${textColor}`}>
                            {dashboardData.last24Hours.transactions}
                        </div>
                    </div>
                    <div className={`text-xs ${textMuted}`}>
                        تێکڕای: {formatNumber(dashboardData.hourlyStats.averageTransaction)} د.
                    </div>
                </div>
            </div>

            {/* Charts and Top Lists */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                {/* Hourly Chart */}
                <div className="lg:col-span-2">
                    {renderHourlyChart()}
                </div>

                {/* Top Products */}
                <div>
                    {renderTopProducts()}
                </div>
            </div>

            {/* Second Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                {/* Recent Transactions */}
                <div className="lg:col-span-2">
                    {renderRecentTransactions()}
                </div>

                {/* Top Customers */}
                <div>
                    {renderTopCustomers()}
                </div>
            </div>

            {/* Performance Stats */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {renderPerformanceStats()}

                {/* Summary Card */}
                <div className={`${cardBg} rounded-2xl shadow-lg p-6 border`}>
                    <h3 className={`text-xl font-bold ${textColor} mb-6`}>کورتەی کارایی</h3>
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <span className={`${textMuted}`}>واسڵ کراو:</span>
                            <span className={`font-bold ${textColor}`}>
                                {formatNumber(dashboardData.last24Hours.settled)} د.
                            </span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className={`${textMuted}`}>واسڵ نەکراو:</span>
                            <span className={`font-bold ${textColor}`}>
                                {formatNumber(dashboardData.last24Hours.unsettled)} د.
                            </span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className={`${textMuted}`}>دیاری:</span>
                            <span className={`font-bold text-orange-500`}>
                                {formatNumber(dashboardData.last24Hours.gift)} د.
                            </span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className={`${textMuted}`}>مووچە:</span>
                            <span className={`font-bold text-indigo-500`}>
                                {formatNumber(dashboardData.last24Hours.salary)} د.
                            </span>
                        </div>
                        <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                            <div className="flex justify-between items-center">
                                <span className={`font-bold ${textColor}`}>کۆی گشتی:</span>
                                <span className={`text-xl font-bold ${
                                    dashboardData.last24Hours.profit >= 0 
                                        ? (darkMode ? 'text-green-400' : 'text-green-600')
                                        : (darkMode ? 'text-red-400' : 'text-red-600')
                                }`}>
                                    {formatNumber(dashboardData.last24Hours.profit)} د.
                                </span>
                            </div>
                        </div>
                    </div>
                    
                    {/* Insights */}
                    <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                        <h4 className={`font-bold ${textColor} mb-3`}>بینینەکان</h4>
                        <ul className="space-y-2">
                            {dashboardData.last24Hours.profit >= 0 && (
                                <li className={`flex items-center text-sm ${darkMode ? 'text-green-400' : 'text-green-600'}`}>
                                    <span className="ml-2">✅</span>
                                    <span>قازانجت هەیە لە ماوەی دیاریکراودا</span>
                                </li>
                            )}
                            {dashboardData.last24Hours.unsettled > 0 && (
                                <li className={`flex items-center text-sm ${darkMode ? 'text-yellow-400' : 'text-yellow-600'}`}>
                                    <span className="ml-2">⚠️</span>
                                    <span>{formatNumber(dashboardData.last24Hours.unsettled)} د. واسڵ نەکراو ماون</span>
                                </li>
                            )}
                            {dashboardData.hourlyStats.peakHour && (
                                <li className={`flex items-center text-sm ${textMuted}`}>
                                    <span className="ml-2">⏰</span>
                                    <span>باشترین کات: {dashboardData.hourlyStats.peakHour.hour}</span>
                                </li>
                            )}
                        </ul>
                    </div>
                </div>
            </div>

            {/* Last Update Time */}
            <div className={`${cardBg} backdrop-blur-sm rounded-2xl shadow-lg p-4 border text-center`}>
                <p className={`${textMuted} text-sm`}>
                    دوایین نوێکردنەوە: {new Date().toLocaleTimeString('ar-IQ', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                    })}
                    {realtimeUpdates && ' (نوێکردنەوەی خۆکار چالاکە)'}
                </p>
            </div>
        </div>
    );
};

export default Dashboard24;