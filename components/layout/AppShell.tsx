"use client";

import React, { useMemo, useState } from "react";
import { useCollege } from "@/context/CollegeContext";
import { ActiveModule, UserRole } from "@/types/college";
import { RoleBadge } from "@/components/ui/Badge";
import {
  Bell,
  BookOpen,
  CalendarDays,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareWarning,
  Moon,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  UserCog,
  Users,
  X,
} from "lucide-react";

interface NavItem {
  id: ActiveModule;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  badge?: number;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    currentUser,
    appMode,
    collegeName,
    activeModule,
    setActiveModule,
    globalSearch,
    setGlobalSearch,
    theme,
    toggleTheme,
    logout,
    complaints,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCollege();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const role = currentUser?.role ?? "student";

  const activeComplaintBadge = useMemo(() => {
    if (!currentUser) return 0;
    if (role === "student") {
      return complaints.filter(
        (c) =>
          c.studentUserId === currentUser.id && c.status !== "Resolved"
      ).length;
    }
    if (role === "admin") {
      return complaints.filter((c) => c.status !== "Resolved").length;
    }
    if (role === "dean") {
      return complaints.filter(
        (c) =>
          (c.assignedTo === "dean" || c.isEscalated) &&
          c.status !== "Resolved"
      ).length;
    }
    return complaints.filter(
      (c) => c.assignedTo === role && c.status !== "Resolved"
    ).length;
  }, [complaints, currentUser, role]);

  const navItems: NavItem[] = useMemo(
    () => [
      {
        id: "dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        roles: [
          "admin",
          "dean",
          "hod",
          "warden",
          "caretaker",
          "sports",
          "faculty",
          "student",
        ],
      },
      {
        id: "complaints",
        label: role === "student" ? "Complaint Portal" : "Grievance Inbox",
        icon: MessageSquareWarning,
        roles: [
          "admin",
          "dean",
          "hod",
          "warden",
          "caretaker",
          "sports",
          "student",
        ],
        badge: activeComplaintBadge,
      },
      {
        id: "directory",
        label: "Directory",
        icon: Users,
        roles: ["admin", "dean", "hod", "faculty", "warden", "student"],
      },
      {
        id: "attendance",
        label: "Attendance",
        icon: ClipboardCheck,
        roles: ["admin", "dean", "hod", "faculty", "student"],
      },
      {
        id: "timetable",
        label: "Timetable",
        icon: CalendarDays,
        roles: ["admin", "dean", "hod", "faculty", "student"],
      },
      {
        id: "assignments",
        label: "Assignments",
        icon: BookOpen,
        roles: ["admin", "hod", "faculty", "student"],
      },
      {
        id: "exams",
        label: "Exams & Results",
        icon: FileText,
        roles: ["admin", "dean", "hod", "faculty", "student"],
      },
      {
        id: "notices",
        label: "Notice Board",
        icon: Megaphone,
        roles: [
          "admin",
          "dean",
          "hod",
          "warden",
          "caretaker",
          "sports",
          "faculty",
          "student",
        ],
      },
      {
        id: "fees",
        label: "Fee Management",
        icon: CreditCard,
        roles: ["admin", "dean", "student"],
      },
      {
        id: "users",
        label: "User Credentials",
        icon: UserCog,
        roles: ["admin"],
      },
      {
        id: "settings",
        label: "Settings & Security",
        icon: Settings,
        roles: [
          "admin",
          "dean",
          "hod",
          "warden",
          "caretaker",
          "sports",
          "faculty",
          "student",
        ],
      },
    ],
    [role, activeComplaintBadge]
  );

  const visibleNav = navItems.filter((n) => n.roles.includes(role));

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications.filter((n) => {
      const matchesRole = n.targetRoles.includes(currentUser.role);
      if (!matchesRole) return false;
      if (n.targetUserId && n.targetUserId !== currentUser.id) return false;
      return true;
    });
  }, [notifications, currentUser]);

  const unreadCount = useMemo(() => {
    if (!currentUser) return 0;
    return userNotifications.filter((n) => !n.readBy.includes(currentUser.id))
      .length;
  }, [userNotifications, currentUser]);

  if (!currentUser) return null;

  const handleSelectNav = (id: ActiveModule) => {
    setActiveModule(id);
    setMobileMenuOpen(false);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          {!sidebarCollapsed && (
            <div className="truncate">
              <p className="text-sm font-bold text-slate-900 dark:text-white leading-none">
                CampusOS
              </p>
              <p className="mt-1 truncate text-[10px] font-medium text-slate-500 dark:text-slate-400">
                {collegeName} {appMode === "fresh" ? "• Fresh" : ""}
              </p>
            </div>
          )}
        </div>
        <button
          onClick={() => setSidebarCollapsed((c) => !c)}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800"
          aria-label="Toggle sidebar"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelectNav(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition-colors ${
                active
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && (
                  <span className="truncate">{item.label}</span>
                )}
              </div>
              {!sidebarCollapsed && item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Sidebar Footer Profile */}
      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        {!sidebarCollapsed ? (
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {currentUser.avatarInitials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                  {currentUser.fullName}
                </p>
                <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  {currentUser.employeeOrRollId}
                </p>
              </div>
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <RoleBadge role={currentUser.role} />
              <button
                onClick={logout}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:underline dark:text-rose-400"
              >
                <LogOut className="h-3 w-3" />
                Logout
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={logout}
            title="Logout"
            className="flex w-full items-center justify-center rounded-xl p-2.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 transition-all duration-200 no-print ${
          sidebarCollapsed ? "w-[74px]" : "w-64"
        }`}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 sm:px-6 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 no-print">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative max-w-md w-full hidden sm:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search students, notices, tickets (CMP-2026-...)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {currentUser.isDefaultPassword && (
              <button
                onClick={() => setActiveModule("settings")}
                className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Default Password • Lock Account
              </button>
            )}

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle dark mode"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setNotifOpen(false)}
                  />
                  <div className="absolute right-0 z-40 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Notifications ({unreadCount} unread)
                      </span>
                      <button
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {userNotifications.length === 0 ? (
                        <p className="p-6 text-center text-xs text-slate-500">
                          No notifications yet.
                        </p>
                      ) : (
                        userNotifications.map((n) => {
                          const isRead = n.readBy.includes(currentUser.id);
                          return (
                            <button
                              key={n.id}
                              onClick={() => {
                                markNotificationRead(n.id);
                                if (
                                  n.type === "complaint" ||
                                  n.type === "escalation"
                                ) {
                                  setActiveModule("complaints");
                                  setNotifOpen(false);
                                }
                              }}
                              className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                                !isRead
                                  ? "bg-indigo-50/40 dark:bg-indigo-950/20"
                                  : ""
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                  {n.title}
                                </p>
                                {!isRead && (
                                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />
                                )}
                              </div>
                              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                                {n.message}
                              </p>
                              <p className="mt-1 text-[10px] text-slate-400">
                                {n.createdAt}
                              </p>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* User Pill + Logout */}
            <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-[10px] font-bold text-white">
                {currentUser.avatarInitials}
              </div>
              <div className="text-left leading-tight">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {currentUser.fullName}
                </p>
              </div>
              <RoleBadge role={currentUser.role} />
            </div>

            <button
              onClick={logout}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
              title="Logout"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
