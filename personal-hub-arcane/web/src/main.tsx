import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./styles.css";
import { AuthProvider, RequireAdmin } from "./auth";
import { AdminShell, PublicShell } from "./components";
import { HomePage, AboutPage, ContactPage } from "./pages/Public";
import {
  ResumePage,
  SkillsPage,
  ProjectsPage,
  HobbiesPage,
  AchievementsPage,
  BlogListPage,
  BlogPostPage,
} from "./pages/Showcase";
import { LoginPage, ResetPage, VerifyPage } from "./pages/Login";
import { DashboardPage, ProfilePage, SettingsPage, AccountPage } from "./pages/Admin";
import {
  SkillsAdminPage,
  ProjectsAdminPage,
  HobbiesAdminPage,
  AchievementsAdminPage,
  ResumeAdminPage,
} from "./pages/Content";
import { BlogAdminPage, ArticleEditorPage } from "./pages/Blog";
import { DocumentsPage, MediaPage } from "./pages/Files";
import { BackupPage } from "./pages/Backup";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicShell />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/resume" element={<ResumePage />} />
            <Route path="/skills" element={<SkillsPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/hobbies" element={<HobbiesPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
            <Route path="/blog" element={<BlogListPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="/contact" element={<ContactPage />} />
          </Route>

          <Route path="/login" element={<LoginPage />} />
          <Route path="/reset" element={<ResetPage />} />
          <Route path="/verify" element={<VerifyPage />} />

          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminShell />
              </RequireAdmin>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="resume" element={<ResumeAdminPage />} />
            <Route path="skills" element={<SkillsAdminPage />} />
            <Route path="projects" element={<ProjectsAdminPage />} />
            <Route path="hobbies" element={<HobbiesAdminPage />} />
            <Route path="achievements" element={<AchievementsAdminPage />} />
            <Route path="blog" element={<BlogAdminPage />} />
            <Route path="blog/:id" element={<ArticleEditorPage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="media" element={<MediaPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="backup" element={<BackupPage />} />
            <Route path="account" element={<AccountPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);

function NotFoundPage() {
  return (
    <div className="hub-container py-24 text-center">
      <h1 className="display text-5xl">Not found</h1>
      <p className="mt-3 text-sm text-muted-foreground">That page does not exist.</p>
      <a href="/" className="btn mt-6 inline-flex">
        Back home
      </a>
    </div>
  );
}