import { InboxProvider } from "./context/InboxContext";

import { BrowserRouter } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { LanguageProvider } from "./context/LanguageContext";
import { AppProvider } from "./context/AppContext";

import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import AppRoutes from "./routes/AppRoutes";
import GlobalAssistant from "./components/ai/GlobalAssistant";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ThemeProvider>
          <LanguageProvider>
            <AppProvider><InboxProvider>
              <div className="min-h-screen bg-white text-slate-900">
                <Navbar />

                <AppRoutes />

                <Footer />

                {/* Floating AI assistant on every page */}
                <GlobalAssistant />
              </div>
            </InboxProvider></AppProvider>
          </LanguageProvider>
        </ThemeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
