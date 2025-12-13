import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Users, ShoppingCart, DollarSign, Activity, BarChart3, Menu, X, Download, ChevronDown, LogOut, Settings, Sun, Moon, Wallet } from "lucide-react";
import axios from "axios";
import useDarkMode from "../../ui/useDarkMode";

export default function Nav() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const sidebarRef = useRef(null);
  const { darkMode, toggleDarkMode } = useDarkMode();
  const [currentUser, setCurrentUser] = useState({ 
  name: "A", 
  role: 2
});

  const location = useLocation();
  const navigate = useNavigate();

  // Fetch user data from localStorage
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const storedUserName = localStorage.getItem("userName");
    const storedUserRule = localStorage.getItem("userRule");

    if (storedUser) {
      try {
        const userData = JSON.parse(storedUser);
        setCurrentUser(prev => ({
          ...prev,
          name: userData.name || storedUserName || "A",
  
          role: userData.role || parseInt(storedUserRule) || 2
        }));
      } catch (error) {
        console.error("Error parsing user data:", error);
      }
    }
  }, []);

  // Define navigation links based on user rule using if/else
  let navLinks;
  if (currentUser.role == 2) {
    // Block Factory navigation (rule 2)
    navLinks = [
      { to: "/dashboard", icon: BarChart3, label: "داشبۆرد" },
      { to: "/expenses", icon: Wallet, label: "مەسرەف" },
      { to: "/Selles", icon: ShoppingCart, label: "فرۆشتن" },
      
     
      { to: "/employees", icon: Users, label: "کارمەندان" },
      { to: "/reports", icon: Download, label: "ڕاپۆرت" },
      { to: "/settings", icon: Settings, label: "ڕێکخستن" },
    ];
  } else if (currentUser.role == 3) {
    // Sand Factory navigation (rule 3)
    navLinks = [
      { to: "/dashboardLM", icon: BarChart3, label: "داشبۆرد" },
      { to: "/expensesLM", icon: Wallet, label: "مەسرەف" },
      { to: "/SellesLM", icon: ShoppingCart, label: "فرۆشتن" },
    
     
      { to: "/employeesLM", icon: Users, label: "کارمەندان" },
      { to: "/reportsLM", icon: Download, label: "ڕاپۆرت" },
      { to: "/settingsLM", icon: Settings, label: "ڕێکخستن" },
    ];
  }

  // Factory configuration
  const factoryConfig = {
    2: {
      title: "کارگەی بلۆک",
      subtitle: "Block Factory"
    },
    3: {
      title: "کارگەی لم", 
      subtitle: "Sand Factory"
    }
  };

  const factoryInfo = factoryConfig[currentUser.role] || factoryConfig[2];

  // Click outside to close dropdown/sidebar
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (sidebarOpen && sidebarRef.current && !sidebarRef.current.contains(event.target) && !event.target.closest('[data-menu-button]')) {
        setSidebarOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [sidebarOpen]);

  // Close sidebar on route change
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Prevent body scroll when sidebar open
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; }
  }, [sidebarOpen]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userName");
    localStorage.removeItem("userRule");
    navigate("/");
    setDropdownOpen(false);
  };

  return (
    <div className={`${darkMode ? "bg-gray-900 text-gray-100" : "bg-white text-gray-900"} transition-colors duration-500`} dir="rtl">

      {/* Mobile overlay */}
      {sidebarOpen && <div className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <aside
        ref={sidebarRef}
        className={`fixed top-0 right-0 border-l h-full w-64 md:w-72 lg:w-64 2xl:w-72 ${darkMode ? "bg-gray-800 border-gray-700 text-gray-100" : "bg-white border-gray-200 text-gray-900"} transform transition-transform duration-300 z-50 ${sidebarOpen ? "translate-x-0" : "translate-x-full"} lg:translate-x-0 shadow-xl lg:shadow-none`}
      >
        <div className="p-4 md:p-6 h-full flex flex-col">

          {/* Header */}
          <div className="flex items-center justify-between mb-6 md:mb-8">
            <div className="flex-1 min-w-0">
              <h1 className={`text-xl md:text-2xl font-bold truncate ${darkMode ? "text-white" : "text-gray-900"}`}>
                {factoryInfo.title}
              </h1>
              <p className={`text-xs md:text-sm mt-1 truncate ${darkMode ? "text-gray-300" : "text-gray-500"}`}>
                {factoryInfo.subtitle}
              </p>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden flex-shrink-0 p-1">
              <X size={20} className={`${darkMode ? "text-gray-300" : "text-gray-600"}`} />
            </button>
          </div>

          {/* User dropdown */}
          <div className="relative w-full mb-4 md:mb-6">
            <div
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className={`flex items-center justify-between cursor-pointer select-none p-3 rounded-lg transition-colors ${darkMode ? "bg-gray-700 hover:bg-gray-600 text-gray-100" : "bg-gray-100 hover:bg-gray-200 text-gray-900"}`}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-8 h-8 md:w-10 md:h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`font-semibold text-sm truncate ${darkMode ? "text-white" : "text-gray-900"}`}>{currentUser.name}</p>
                  <p className={`text-xs truncate ${darkMode ? "text-gray-300" : "text-gray-600"} capitalize`}>{currentUser.role}</p>
                  <p className={`text-xs truncate ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                    {currentUser.role === 3 ? "کارگەی لم" : "کارگەی بلۆک"}
                  </p>
                </div>
              </div>
              <ChevronDown size={16} className={`transition-transform duration-200 flex-shrink-0 ${dropdownOpen ? "rotate-180" : "rotate-0"}`} />
            </div>

            {dropdownOpen && (
              <div ref={dropdownRef} className={` top-full left-0 right-0 mt-2 rounded-lg shadow-lg border p-2 z-50 ${darkMode ? "bg-gray-700 border-gray-600" : "bg-white border-gray-200"}`}>
                <Link 
                  to={currentUser.role === 2 ? "/settings" : "/settingsLM"} 
                  className={`flex items-center w-full rounded-lg px-3 py-2 text-sm transition-colors ${darkMode ? "text-gray-300 hover:bg-gray-600" : "text-gray-600 hover:bg-gray-100"}`}
                  onClick={() => setDropdownOpen(false)}
                >
                  <Settings size={16} className="ml-2 flex-shrink-0" />
                  <span className="truncate">ڕێکخستن</span>
                </Link>
                <button 
                  onClick={handleLogout} 
                  className={`flex items-center w-full rounded-lg px-3 py-2 text-sm mt-1 transition-colors ${darkMode ? "text-red-300 hover:bg-gray-600" : "text-red-600 hover:bg-gray-100"}`}
                >
                  <LogOut size={16} className="ml-2 flex-shrink-0" />
                  <span className="truncate">چوونەدەرەوە</span>
                </button>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="space-y-1 md:space-y-2 flex-1 overflow-y-auto">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.to;
              return (
                <Link 
                  key={link.to} 
                  to={link.to} 
                  className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-200 group ${darkMode ? "hover:bg-gray-700" : "hover:bg-gray-500 hover:text-white"} ${isActive ? "bg-blue-700 text-blue-100 border-r-2 border-blue-500" : ""}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon size={20} className={`flex-shrink-0 ${isActive ? "scale-110" : "group-hover:scale-105"} transition-transform`} />
                  <span className="text-sm md:text-base font-medium">{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Theme toggle mobile */}
          <div className={`pt-4 mt-4 border-t ${darkMode ? "border-gray-700" : "border-gray-200"} lg:hidden`}>
            <button onClick={toggleDarkMode} className={`flex items-center gap-3 w-full p-3 rounded-lg transition-colors ${darkMode ? "hover:bg-gray-700 text-gray-100" : "hover:bg-gray-100 text-gray-900"}`}>
              {darkMode ? <Sun size={20} className="text-yellow-300" /> : <Moon size={20} className="text-gray-600" />}
              <span className="text-sm md:text-base">{darkMode ? "ڕووناک" : "تاریک"}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Header */}
      <div className="lg:mr-64 xl:mr-64 2xl:mr-72 fixed z-30 w-full lg:w-[calc(100%-16rem)] xl:w-[calc(100%-16rem)] 2xl:w-[calc(100%-18rem)]">
        <header className={`shadow-sm border-b sticky top-0 z-30 transition-colors duration-500 p-3 md:p-4 flex items-center justify-between ${darkMode ? "bg-gray-800 border-gray-700 text-gray-100" : "bg-white border-gray-200 text-gray-900"}`}>
          <div className="flex items-center gap-3 md:gap-4">
            <button data-menu-button onClick={() => setSidebarOpen(true)} className={`lg:hidden p-2 md:p-3 rounded-xl hover:scale-105 active:scale-95 transition-all duration-300 ease-in-out ${darkMode ? "text-gray-100 bg-gray-700 hover:bg-gray-600" : "text-gray-800 bg-gray-200 hover:bg-gray-300"}`}>
              <Menu size={20} className="md:w-6 md:h-6" />
            </button>
            <div>
              <h2 className={`text-lg md:text-xl font-semibold ${darkMode ? "text-gray-100" : "text-gray-800"}`}>
                {factoryInfo.title} - سیستەمی بەڕێوەبردن
              </h2>
              <p className={`text-xs md:text-sm ${darkMode ? "text-gray-300" : "text-gray-600"} hidden sm:block`}>
                {factoryInfo.subtitle} Management System
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 md:gap-3">
            {/* Theme toggle desktop */}
            <button onClick={toggleDarkMode} className={`hidden lg:flex p-2 rounded-full transition hover:scale-110 active:scale-95 ${darkMode ? "bg-gray-700 text-yellow-300" : "bg-gray-200 text-gray-800"}`} title={darkMode ? "Light Mode" : "Dark Mode"}>
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>
      </div>
    </div>
  );
}