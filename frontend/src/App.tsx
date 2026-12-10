import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { Layout } from "@/components/Layout";
import { AuthPage } from "@/pages/AuthPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { TutorPage } from "@/pages/TutorPage";
import { MyLearningPage } from "@/pages/MyLearningPage";
import { MaterialsPage } from "@/pages/MaterialsPage";
import { QuizzesPage } from "@/pages/QuizzesPage";
import { FlashcardsPage } from "@/pages/FlashcardsPage";
import { MindMapsPage } from "@/pages/MindMapsPage";
import { ExamPrepPage } from "@/pages/ExamPrepPage";
import { RoadmapPage } from "@/pages/RoadmapPage";
import { AnalyticsPage } from "@/pages/AnalyticsPage";
import { AchievementsPage } from "@/pages/AchievementsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { TeacherHubPage } from "@/pages/TeacherHubPage";
import { ResponsibleAIPage } from "@/pages/ResponsibleAIPage";

const queryClient = new QueryClient();

const ProtectedRoutes: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Loading AI Study Buddy 2.0...
      </div>
    );
  }
  if (!user) return <AuthPage />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/tutor" element={<TutorPage />} />
        <Route path="/my-learning" element={<MyLearningPage />} />
        <Route path="/materials" element={<MaterialsPage />} />
        <Route path="/quizzes" element={<QuizzesPage />} />
        <Route path="/flashcards" element={<FlashcardsPage />} />
        <Route path="/mind-maps" element={<MindMapsPage />} />
        <Route path="/exam-prep" element={<ExamPrepPage />} />
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/achievements" element={<AchievementsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/teacher" element={<TeacherHubPage />} />
        <Route path="/responsible-ai" element={<ResponsibleAIPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <ProtectedRoutes />
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;

