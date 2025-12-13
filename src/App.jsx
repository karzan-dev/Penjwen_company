import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import Login from "./components/login/login";
import Nav from "./components/dashboard/nav/nav";
import Expenses from "./components/dashboard/expenses";
import Dashboard from "./components/dashboard/Dashboard";
import Employees from "./components/dashboard/employee";
import UserManagement from "./components/dashboard/nav/setting";
import Dashboardw from "./components/L_M/dashboard";
import Selles from "./components/dashboard/selles";
import EmployeesLM from "./components/L_M/employeesLM";
import SettingsLM from "./components/dashboard/nav/settinglm";
import ExpenseFormLM from "./components/L_M/expensesLM";
import SalesFormLM from "./components/L_M/sellesLM";
import Reports from "./components/dashboard/report";
import ReportLM from "./components/L_M/reportLM";
function LoadingScreen() {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 z-[9999]">
      <div className="animate-spin rounded-full h-14 w-14 border-t-4 border-blue-500 mb-4"></div>
      <p className="text-gray-700 dark:text-gray-300 text-lg font-medium">
        پەیجەکە بار دەکرێت...
      </p>
    </div>
  );
}

function AppContent() {
  const token = localStorage.getItem("token");
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);

  // Get user data from localStorage
  useEffect(() => {
    if (token) {
      const userData = localStorage.getItem("user");
      const userName = localStorage.getItem("userName");
      const userRule = localStorage.getItem("userRule");
      
      if (userData) {
        try {
          const parsedUser = JSON.parse(userData);
          setUser({
            id: 1,
            name: parsedUser.name || userName || "ئەدمین",
            role: parsedUser.role || "user",
            email: parsedUser.email || "user@factory.com",
            rule: parsedUser.rule || parseInt(userRule) || 2 // Use rule instead of role
          });
        } catch (error) {
          console.error("Error parsing user data:", error);
          // Set default user if parsing fails
          setUser({
            id: 1,
            name: userName || "ئەدمین",
            role: "user",
            email: "user@factory.com",
            rule: parseInt(userRule) || 2
          });
        }
      } else {
        // Use separate localStorage items if no user object
        setUser({
          id: 1,
          name: userName || "ئەدمین",
          role: "user",
          email: "user@factory.com",
          rule: parseInt(userRule) || 2
        });
      }
    }
  }, [token]);

  // 🔄 Show loader when route changes
  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(timer);
  }, [location]);

  if (loading) return <LoadingScreen />;

  return (
    <>
      {token && user && <Nav user={user} />}
      <Routes>
        <Route
          path="/"
          element={token ? <Navigate to="/dashboard" /> : <Login />}
        />
        
        {/* Dashboard route - rule 3 users see Dashboardw, others see regular Dashboard */}
        <Route
          path="/dashboard"
          element={
            token ? (
              user && user.rule === 3 ? ( // Changed from role to rule
                <Dashboardw />
              ) : (
                <Dashboard />
              )
            ) : (
              <Navigate to="/" />
            )
          }
        />

        {/* Employees route - rule 3 users see EmployeesLM, others see regular Employees */}
        <Route
          path="/employees"
          element={
            token ? (
              user && user.rule === 3 ? ( // Changed from role to rule
                <EmployeesLM />
              ) : (
                <Employees />
              )
            ) : (
              <Navigate to="/" />
            )
          }
        />

        {/* Selles route - rule 3 users see SellesLM, others see regular Selles */}
        <Route
          path="/selles"
          element={
            token ? (
              user && user.rule === 3 ? ( // Changed from role to rule
                <div>SellesLM Page (To be created)</div> // You'll need to create this component
              ) : (
                <Selles />
              )
            ) : (
              <Navigate to="/" />
            )
          }
        />

        {/* Settings route - rule 3 users see SettingsLM, others see regular Settings */}
        <Route
          path="/settings"
          element={
            token ? (
              user && user.rule === 3 ? ( // Changed from role to rule
                <div>SettingsLM Page (To be created)</div> // You'll need to create this component
              ) : (
                <UserManagement />
              )
            ) : (
              <Navigate to="/" />
            )
          }
        />
        
        {/* Expenses route - rule 3 users see ExpensesLM, others see regular Expenses */}
        <Route
          path="/expenses"
          element={
            token ? (
              user && user.rule === 3 ? ( // Changed from role to rule
                <div>ExpensesLM Page (To be created)</div> // You'll need to create this component
              ) : (
                <Expenses />
              )
            ) : (
              <Navigate to="/" />
            )
          }
        />

        {/* Products route */}
        <Route
          path="/products"
          element={
            token ? (
              user && user.rule === 3 ? (
                <div>ProductsLM Page (To be created)</div>
              ) : (
                <div>Products Page (To be created)</div>
              )
            ) : (
              <Navigate to="/" />
            )
          }
        />

        {/* Costs route */}
        <Route
          path="/costs"
          element={
            token ? (
              user && user.rule === 3 ? (
                <div>CostsLM Page (To be created)</div>
              ) : (
                <div>Costs Page (To be created)</div>
              )
            ) : (
              <Navigate to="/" />
            )
          }
        />

        {/* Reports route */}
        <Route
          path="/reports"
          element={
            token ? (
              user && user.rule === 3 ? (
                <div><ReportLM/> </div>
              ) : (
                <div><Reports /></div>
              )
            ) : (
              <Navigate to="/" />
            )
          }
        />

        {/* LM-specific routes for direct navigation */}
        <Route
          path="/dashboardLM"
          element={token ? <Dashboardw /> : <Navigate to="/" />}
        />
        <Route
          path="/employeesLM"
          element={token ? <EmployeesLM /> : <Navigate to="/" />}
        />
        <Route
          path="/sellesLM"
          element={token ? <SalesFormLM /> : <Navigate to="/" />}
        />
        <Route
          path="/settingsLM"
          element={token ? <SettingsLM /> : <Navigate to="/" />}
        />
        <Route
          path="/expensesLM"
          element={token ? <ExpenseFormLM /> : <Navigate to="/" />}
        />
        <Route
          path="/productsLM"
          element={token ? <div>ProductsLM Page</div> : <Navigate to="/" />}
        />
        <Route
          path="/costsLM"
          element={token ? <div>CostsLM Page</div> : <Navigate to="/" />}
        />
        <Route
          path="/reportsLM"
          element={token ? <div><ReportLM/></div> : <Navigate to="/" />}
        />

        {/* Catch all route */}
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}