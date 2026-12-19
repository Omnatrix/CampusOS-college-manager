"use client";

import React from "react";
import { useCollege } from "@/context/CollegeContext";
import { LoginPage } from "@/components/auth/LoginPage";
import { SecurityOnboardingModal } from "@/components/auth/SecurityOnboardingModal";
import { SetupWizardModal } from "@/components/modules/SetupWizardModal";
import { AppShell } from "@/components/layout/AppShell";
import { ComplaintPortal } from "@/components/modules/ComplaintPortal";
import { DirectoryModule } from "@/components/modules/DirectoryModule";
import { AttendanceModule } from "@/components/modules/AttendanceModule";
import { TimetableModule } from "@/components/modules/TimetableModule";
import { AssignmentsModule } from "@/components/modules/AssignmentsModule";
import { ExamsModule } from "@/components/modules/ExamsModule";
import { NoticesModule } from "@/components/modules/NoticesModule";
import { FeesModule } from "@/components/modules/FeesModule";
import { UserCredentialManager } from "@/components/modules/UserCredentialManager";
import { SecuritySettingsModule } from "@/components/modules/SecuritySettingsModule";
import {
  AdminDashboard,
  DeanDashboard,
  HodDashboard,
} from "@/components/dashboards/LeadershipDashboards";
import {
  CaretakerDashboard,
  SportsDashboard,
  WardenDashboard,
} from "@/components/dashboards/CampusOpsDashboards";
import {
  FacultyDashboard,
  StudentDashboard,
} from "@/components/dashboards/AcademicDashboards";
import { GraduationCap } from "lucide-react";

export function CollegeApp() {
  const { isHydrated, authLoading, currentUser, activeModule } = useCollege();

  if (!isHydrated || authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white animate-pulse">
          <GraduationCap className="h-6 w-6" />
        </div>
        <p className="text-xs font-medium">Loading CampusOS workspace...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage />;
  }

  const renderDashboard = () => {
    switch (currentUser.role) {
      case "admin":
        return <AdminDashboard />;
      case "dean":
        return <DeanDashboard />;
      case "hod":
        return <HodDashboard />;
      case "warden":
        return <WardenDashboard />;
      case "caretaker":
        return <CaretakerDashboard />;
      case "sports":
        return <SportsDashboard />;
      case "faculty":
        return <FacultyDashboard />;
      case "student":
      default:
        return <StudentDashboard />;
    }
  };

  const renderModule = () => {
    switch (activeModule) {
      case "dashboard":
        return renderDashboard();
      case "complaints":
        return <ComplaintPortal />;
      case "directory":
        return <DirectoryModule />;
      case "attendance":
        return <AttendanceModule />;
      case "timetable":
        return <TimetableModule />;
      case "assignments":
        return <AssignmentsModule />;
      case "exams":
        return <ExamsModule />;
      case "notices":
        return <NoticesModule />;
      case "fees":
        return <FeesModule />;
      case "users":
        return <UserCredentialManager />;
      case "settings":
        return <SecuritySettingsModule />;
      default:
        return renderDashboard();
    }
  };

  if (currentUser.isDefaultPassword) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <SecurityOnboardingModal />
      </div>
    );
  }

  return (
    <AppShell>
      {renderModule()}
      <SecurityOnboardingModal />
      <SetupWizardModal />
    </AppShell>
  );
}
