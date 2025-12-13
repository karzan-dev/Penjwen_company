import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [focusField, setFocusField] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    username: "",
    job: "",
    password: "",
  });

  const jobs = ["بەڕێوبەر", "کاری بلۆک", "کارەکانی تر"];
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

try {
  const res = await axios.post(
    `${import.meta.env.VITE_BASE_PATH}/login`,
    {
      email: formData.username,
      password: formData.password,
      jop: formData.job,
    }
  );


  console.log(import.meta.env.VITE_API_URL);

      console.log("Login successful:", res.data);
      localStorage.setItem("info",res.data);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      localStorage.setItem("job", res.data.user.job);

          
      setMessage("✅ چوونەژوورەوە سەرکەوتوو بوو!");

      if (res.data.user.role === 2) {
         setTimeout(() => {
        
        navigate("/dashboard");
        
      }, 1000);
      
      }else if (res.data.user.role === 3) {
          setTimeout(() => {
        navigate("/dashboardLM");
      }, 1000);
      } 
      
     
    } catch (error) {
      console.error("Login failed:", error.response?.data || error.message);
      setMessage(error.response?.data?.message || "❌ چوونەژوورەوە سەرکەوتوو نەبوو.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4 relative overflow-hidden"
      dir="rtl"
    >
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Floating circles */}
        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white shadow-lg opacity-70"
            style={{
              width: Math.random() * 120 + 30 + "px",
              height: Math.random() * 120 + 30 + "px",
              top: Math.random() * 100 + "%",
              left: Math.random() * 100 + "%",
              animation: `float ${Math.random() * 8 + 4}s ease-in-out infinite`,
              animationDelay: Math.random() * 5 + "s",
              filter: "blur(1px)",
            }}
          />
        ))}
        
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="w-full h-full bg-gradient-to-r from-gray-300 via-transparent to-gray-300 bg-[length:50px_50px]"></div>
        </div>
      </div>

      {/* Login Card */}
      <div className="relative z-10 bg-white rounded-2xl shadow-2xl border border-gray-100 p-8 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-gray-800 to-gray-600 rounded-2xl flex items-center justify-center shadow-lg mx-auto mb-4">
            <span className="text-2xl font-bold text-white">BF</span>
          </div>
          <h2 className="text-3xl font-bold text-gray-800 mb-2">
            چوونەژوورەوە
          </h2>
          <p className="text-gray-600 text-sm">
            بەڕێوەبردنی کارگەی بلۆک
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Username Field */}
          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              ناوی بەکارهێنەر
            </label>
            <div className="relative">
              <input
                type="text"
                value={formData.username}
                onChange={(e) =>
                  setFormData({ ...formData, username: e.target.value })
                }
                onFocus={() => setFocusField("username")}
                onBlur={() => setFocusField("")}
                className={`w-full px-4 py-3 rounded-xl outline-none border-2 transition-all duration-300 bg-gray-50 ${
                  focusField === "username"
                    ? "border-gray-600 bg-white shadow-md"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                placeholder="ناوی بەکارهێنەرت بنووسە"
                disabled={isLoading}
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>

          {/* Password Field */}
          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              وشەی نهێنی
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                onFocus={() => setFocusField("password")}
                onBlur={() => setFocusField("")}
                className={`w-full px-4 py-3 rounded-xl border-2 transition-all duration-300 bg-gray-50 pr-12 ${
                  focusField === "password"
                    ? "border-gray-600 bg-white shadow-md"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                placeholder="وشەی نهێنیت بنووسە"
                disabled={isLoading}
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                </svg>
              </div>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
                disabled={isLoading}
              >
                {showPassword ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                    <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
                    <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-4 bg-gradient-to-r from-gray-800 to-gray-700 text-white font-bold rounded-xl shadow-lg transition-all duration-200 ${
              isLoading 
                ? "opacity-70 cursor-not-allowed" 
                : "hover:from-gray-900 hover:to-gray-800 hover:shadow-xl transform hover:scale-105"
            }`}
          >
            {isLoading ? (
              <div className="flex items-center justify-center space-x-2 space-x-reverse">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>چوونەژوورەوە...</span>
              </div>
            ) : (
              "چوونەژوورەوە"
            )}
          </button>

          {/* Message */}
          {message && (
            <div className={`p-3 rounded-lg text-center font-medium text-sm ${
              message.includes("✅") 
                ? "bg-green-50 text-green-700 border border-green-200" 
                : "bg-red-50 text-red-700 border border-red-200"
            }`}>
              {message}
            </div>
          )}

          {/* Footer */}
          <div className="text-center pt-4 border-t border-gray-200">
            <p className="text-gray-600 text-sm">
              سیستەمی بەڕێوەبردنی کارگەی بلۆک
            </p>
            <p className="text-gray-500 text-xs mt-1">
              © 2024 Block Factory
            </p>
          </div>
        </form>
      </div>

      {/* Animations */}
      <style>
        {`
          @keyframes float {
            0%, 100% {
              transform: translateY(0) rotate(0deg);
            }
            50% {
              transform: translateY(-15px) rotate(5deg);
            }
          }
          
          .animate-float {
            animation: float 6s ease-in-out infinite;
          }
        `}
      </style>
    </div>
  );
}