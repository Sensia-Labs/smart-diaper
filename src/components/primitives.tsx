import React from 'react';
import { motion } from 'motion/react';
import './primitives.css';

interface PillButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'lime' | 'outline' | 'parent-lime' | 'parent-outline';
  size?: 'default' | 'lg' | 'compact';
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  children: React.ReactNode;
}

export function PillButton({
  variant = 'lime',
  size = 'default',
  leadingIcon,
  trailingIcon,
  className = '',
  children,
  ...rest
}: PillButtonProps) {
  const sizeClass = size === 'lg' ? 'pill-btn--lg' : size === 'compact' ? 'pill-btn--compact' : '';
  return (
    <button
      type="button"
      className={`pill-btn pill-btn--${variant} ${sizeClass} ${className}`.trim()}
      {...rest}
    >
      {leadingIcon && <span className="pill-btn__leading">{leadingIcon}</span>}
      <span>{children}</span>
      {trailingIcon && <span className="pill-btn__trailing">{trailingIcon}</span>}
    </button>
  );
}

interface StatusChipProps {
  tone: 'normal' | 'attention' | 'neutral';
  iconSrc: string;
  iconWidth?: number;
  iconHeight?: number;
  label: string;
  mono?: boolean;
  fullGrid?: boolean;
}

export function StatusChip({
  tone,
  iconSrc,
  iconWidth = 16,
  iconHeight = 16,
  label,
  mono = false,
  fullGrid = false,
}: StatusChipProps) {
  return (
    <span
      className={`status-chip status-chip--${tone} ${mono ? 'status-chip--mono' : ''} ${
        fullGrid ? 'status-chip--grid' : ''
      }`.trim()}
    >
      <img src={iconSrc} alt="" width={iconWidth} height={iconHeight} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?:
    | 'staff'
    | 'staff-pinned'
    | 'staff-notice'
    | 'parent'
    | 'parent-peach'
    | 'parent-sage'
    | 'parent-lime'
    | 'parent-muted';
  children: React.ReactNode;
}

export function Card({ variant = 'staff', className = '', children, ...rest }: CardProps) {
  return (
    <div className={`cini-card cini-card--${variant} ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}

export interface TabItem {
  id: string;
  label: string;
  activeIconSrc: string;
  idleIconSrc: string;
  badgeCount?: number;
  onSelect: () => void;
}

interface TabBarProps {
  items: TabItem[];
  activeId: string;
  variant: 'staff' | 'parent';
  ariaLabel: string;
}

export function TabBar({ items, activeId, variant, ariaLabel }: TabBarProps) {
  const colsClass = variant === 'staff' ? 'cini-tabbar--4' : 'cini-tabbar--5';
  const iconSize = variant === 'staff' ? 24 : 22;

  return (
    <nav className={`cini-tabbar ${colsClass}`} aria-label={ariaLabel}>
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            className="cini-tabbar__item"
            onClick={item.onSelect}
            aria-current={isActive ? 'page' : undefined}
          >
            <span className="cini-tabbar__pill-wrap">
              {isActive && (
                <motion.span
                  layoutId={`tab-pill-${variant}`}
                  className="cini-tabbar__pill"
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  aria-hidden="true"
                />
              )}
              <span className="cini-tabbar__icon">
                <img
                  src={isActive ? item.activeIconSrc : item.idleIconSrc}
                  alt=""
                  width={iconSize}
                  height={iconSize}
                  aria-hidden="true"
                />
              </span>
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <span className="cini-tabbar__badge" aria-label={`${item.badgeCount} active`}>
                  {item.badgeCount}
                </span>
              )}
            </span>
            <span
              className={`cini-tabbar__label ${isActive ? 'cini-tabbar__label--active' : ''}`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

