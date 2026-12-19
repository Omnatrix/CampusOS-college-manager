import type { Metadata } from "next";
import "./globals.css";
import { CollegeProvider } from "@/context/CollegeContext";
import { ToastContainer } from "@/components/ui/ToastContainer";

export const metadata: Metadata = {
  title: "CampusOS — College Manager & Anonymous AI Grievance Portal",
  description:
    "Modern role-based College Management System with AI-powered anonymous complaint routing and automatic escalation.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">
        <CollegeProvider>
          {children}
          <ToastContainer />
        </CollegeProvider>
      </body>
    </html>
  );
}
