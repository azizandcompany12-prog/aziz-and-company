import React from 'react';
import { Home, LayoutGrid, UtensilsCrossed, ShoppingBag, User } from 'lucide-react';

export type MobileTab = 'home' | 'categories' | 'quote' | 'orders' | 'account';

interface MobileBottomNavProps {
  activeTab: MobileTab;
  onSelectTab: (tab: MobileTab) => void;
  ordersCount: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = React.memo(({
  activeTab,
  onSelectTab,
  ordersCount
}) => {
  const tabs: { id: MobileTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'categories', label: 'Shop', icon: LayoutGrid },
    { id: 'quote', label: 'Ask Price', icon: UtensilsCrossed },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'account', label: 'Account', icon: User }
  ];

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#041F17] border-t border-emerald-900/70 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.22)]"
    >
      <div className="grid grid-cols-5 h-[68px] items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className="relative flex flex-col items-center justify-center min-h-[48px] h-full gap-1 cursor-pointer transition-colors focus:outline-none"
            >
              <div className="relative">
                <Icon
                  className={`w-[22px] h-[22px] transition-colors ${
                    isActive ? 'text-[#EBC986]' : 'text-emerald-100/80'
                  }`}
                />
                {tab.id === 'orders' && ordersCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EBC986] text-[#041F17] text-[10px] font-bold font-mono flex items-center justify-center leading-none">
                    {ordersCount}
                  </span>
                )}
              </div>
              <span
                className={`text-[11px] font-semibold tracking-tight leading-none whitespace-nowrap ${
                  isActive ? 'text-[#EBC986] font-bold' : 'text-emerald-100/80'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});
