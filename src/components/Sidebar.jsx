import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { icon: '🏠', label: 'משחקי היום', route: '/' },
    { icon: '📊', label: 'ניתוח משחק', route: '/analysis' },
    { icon: '🎯', label: 'המלצות', route: '/recommendations' },
    { icon: '📈', label: 'מעקב ביצועים', route: '/track-record' }
  ];

  const isActive = (route) => location.pathname === route;

  return (
    <>
      {/* Mobile Hamburger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 right-4 z-50 md:hidden p-2 rounded-lg glass border border-border hover:bg-accent/20 transition"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Sidebar */}
      <aside
        className={`fixed right-0 top-0 h-screen w-64 glass border-l border-border transition-transform duration-300 z-40 md:translate-x-0 flex flex-col ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Logo Section */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-3 mb-2">
            <img
              src="https://i.ibb.co/3mR830N2/2026-04-15-122744.png"
              alt="הזאב"
              className="w-12 h-12 rounded-lg"
            />
            <div>
              <h1 className="text-xl font-bold text-foreground">הזאב</h1>
              <p className="text-xs text-muted-foreground">מערכת ניתוח</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.route}
              to={item.route}
              onClick={() => setIsOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                isActive(item.route)
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground hover:bg-accent/20'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-border">
          <p className="text-xs text-muted-foreground text-center">הזאב v3.0</p>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}