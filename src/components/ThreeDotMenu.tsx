import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical, type LucideIcon } from 'lucide-react';

export interface ThreeDotMenuItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  dividerBefore?: boolean;
}

interface ThreeDotMenuProps {
  items: ThreeDotMenuItem[];
  label?: string;
  align?: 'left' | 'right';
  buttonClassName?: string;
}

interface MenuCoords {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

export function ThreeDotMenu({
  items,
  label = 'More options',
  align = 'right',
  buttonClassName,
}: ThreeDotMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const visibleItems = items.filter(Boolean);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;

    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const estimatedHeight = Math.min(440, visibleItems.length * 36 + 24);
      const openUpward = rect.bottom + estimatedHeight > window.innerHeight - 12 && rect.top > window.innerHeight / 2;

      const next: MenuCoords = {};
      if (openUpward) {
        next.bottom = Math.max(8, window.innerHeight - rect.top + 6);
      } else {
        next.top = Math.max(8, rect.bottom + 6);
      }

      if (align === 'right') {
        next.right = Math.max(8, window.innerWidth - rect.right);
      } else {
        next.left = Math.max(8, rect.left);
      }
      setCoords(next);
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, align, visibleItems.length]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (visibleItems.length === 0) return null;

  return (
    <div className="relative inline-flex shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={
          buttonClassName ||
          'p-2 rounded-lg border border-white/15 hover:border-white/30 bg-[#090C12] text-slate-300 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400'
        }
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              right: coords.right,
            }}
            className="z-[100] min-w-[224px] max-h-[min(75vh,440px)] overflow-y-auto rounded-xl bg-[#111622] border border-white/15 shadow-2xl py-1.5 backdrop-blur"
          >
            {visibleItems.map((item, idx) => {
              const Icon = item.icon;
              const showDivider =
                item.dividerBefore || (item.danger && idx > 0 && !visibleItems[idx - 1].danger);
              return (
                <div key={item.id}>
                  {showDivider && <div className="my-1 border-t border-white/10" />}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={() => {
                      setOpen(false);
                      item.onClick();
                    }}
                    className={`w-full px-3.5 py-2 text-left text-xs font-medium flex items-center gap-2.5 whitespace-nowrap transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      item.danger
                        ? 'text-red-300 hover:bg-red-500/15 hover:text-red-200'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {Icon && (
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          item.danger ? 'text-red-400' : 'text-amber-400'
                        }`}
                      />
                    )}
                    <span>{item.label}</span>
                  </button>
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}
