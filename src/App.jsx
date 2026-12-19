import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import NavBar from "./component/NavBar";
import Career from "./component/Career";
import Hero from "./component/Hero";
import Companies from "./component/Companies";
import Dream from "./component/Dream";
import Resources from "./component/Resources";
import Footer from "./components/ui/Footer";
import Preferences from "./component/Preferences";
import { Toaster } from "sonner";

import Jobs from "./pages/Job";
import JobDetail from "./pages/JobDetail";
import SavedJobs from "./pages/SavedJobs";
import Applications from "./pages/Applications";
import SignIn from "./pages/SignIn";
import Register from "./pages/Register";
import Salaries from "./pages/Salaries";
import ResumeTemplates from "./pages/ResumeTemplates";
import ResumeBuilder from "./pages/ResumeBuilder";
import ResumeMatch from "./pages/ResumeMatch";
import Employers from "./pages/Employers";
import Legal from "./pages/Legal";
import PostJob from "./pages/PostJob";
import Profile from "./pages/Profile";
import Settings from "./settings/Settings";
import Help from "./pages/Help";
import ProtectedRoute from "./component/ProtectedRoute";

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("jobflow_user");
      if (storedUser) setUser(JSON.parse(storedUser));
    } catch {
      localStorage.removeItem("jobflow_user");
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("jobflow_user");
    setUser(null);
  };

  return (
    <Router>
      <div className="App flex min-h-screen flex-col">
        <NavBar user={user} onLogout={handleLogout} />
        <Toaster position="top-right" richColors />

        <main className="flex-grow">
          <Routes>
            {/* Home */}
            <Route
              path="/"
              element={
                <>
                  <Hero />
                  <Career />
                  <Dream />
                </>
              }
            />

            {/* Auth */}
            <Route path="/signin" element={<SignIn setUser={setUser} />} />
            <Route path="/register" element={<Register setUser={setUser} />} />

            {/* Public Pages */}
            <Route path="/jobs" element={<Jobs />} />
            <Route path="/jobs/:id" element={<JobDetail />} />
            <Route path="/companies" element={<Companies />} />
            <Route path="/resources" element={<Resources />} />
            <Route path="/salaries" element={<Salaries />} />
            <Route path="/resume-templates" element={<ResumeTemplates />} />
            <Route path="/resume-builder" element={<ResumeBuilder />} />
            <Route path="/employers" element={<Employers />} />
            <Route path="/help" element={<Help />} />

            {/* Legal */}
            <Route path="/privacy" element={<Legal />} />
            <Route path="/terms" element={<Legal />} />
            <Route path="/cookies" element={<Legal />} />

            {/* Protected: any signed-in user */}
            <Route element={<ProtectedRoute />}>
              <Route path="/saved" element={<SavedJobs />} />
              <Route path="/applications" element={<Applications />} />
              <Route path="/match" element={<ResumeMatch />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/settings/*" element={<Settings />} />
              <Route path="/preferences" element={<Preferences />} />
              <Route path="/prefrences" element={<Preferences />} /> {/* keep old typo redirect safe */}
            </Route>

            {/* Protected: employer only */}
            <Route element={<ProtectedRoute allowedRole="employer" />}>
              <Route path="/employers/post" element={<PostJob />} />
              <Route path="/employer" element={<PostJob />} />
            </Route>
          </Routes>
        </main>

        <Footer />
      </div>
    </Router>
  );
}

export default App;