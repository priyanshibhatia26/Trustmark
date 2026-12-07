import { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Home,
  Lock,
  Unlock,
  Sparkles,
  BarChart2,
  Info,
  Menu,
  X,
  FileText,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export function Navigation() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const navItems = [
    {
      to: "/home",
      label: "Home",
      description: "Project overview & summary",
      icon: Home,
    },
    {
      to: "/hide",
      label: "Hide Message",
      description: "Embed secret text in an image",
      icon: Lock,
    },
    {
      to: "/extract",
      label: "Extract Message",
      description: "Recover hidden text using a key",
      icon: Unlock,
    },
    {
      to: "/quality",
      label: "Image Quality",
      description: "Compare MSE, PSNR & difference",
      icon: Sparkles,
    },
    {
      to: "/steganalysis",
      label: "Steganalysis",
      description: "Histograms, LSB & DCT tests",
      icon: BarChart2,
    },
    {
      to: "/about",
      label: "About",
      description: "How DCT & QIM work",
      icon: Info,
    },
  ];

  return (
    <>
      {/* Mobile Topbar */}
      <header className="mobile-header">
        <button
          type="button"
          className="btn-icon-mobile"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="mobile-brand">
          <FileText size={18} className="brand-icon-simple" />
          <span className="mobile-brand-title">TrustMark</span>
        </div>
        <ThemeToggle />
      </header>

      {/* Backdrop for mobile */}
      {mobileOpen && (
        <div
          className="mobile-backdrop"
          onClick={() => setMobileOpen(false)}
          role="presentation"
        />
      )}

      {/* Sidebar */}
      <aside className={`dashboard-sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="sidebar-brand-block">
          <div className="brand-logo-simple">
            <FileText size={22} />
          </div>
          <div className="sidebar-brand-text">
            <span className="brand-title">TrustMark</span>
            <span className="brand-subtitle">Image Steganography Project</span>
          </div>
          <button
            type="button"
            className="btn-close-mobile"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation list */}
        <nav className="sidebar-nav">
          <div className="nav-group-label">PROJECT NAVIGATION</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `sidebar-nav-link ${isActive ? "active" : ""}`
                }
              >
                <div className="nav-link-icon-wrap">
                  <Icon size={18} />
                </div>
                <div className="nav-link-content">
                  <span className="nav-link-label">{item.label}</span>
                  <span className="nav-link-desc">{item.description}</span>
                </div>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer with clear theme toggle */}
        <div className="sidebar-footer">
          <div className="theme-toggle-row">
            <span className="theme-row-label">Theme Mode:</span>
            <ThemeToggle />
          </div>
          <div className="sidebar-college-note">
            College Assignment • DCT & QIM
          </div>
        </div>
      </aside>
    </>
  );
}
