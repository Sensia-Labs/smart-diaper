import React from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { TabBar, type TabItem } from '../../components/primitives';
import './parent.css';

interface ParentShellProps {
  activeTab: 'home' | 'diaper' | 'updates' | 'journal' | 'profile';
  children: React.ReactNode;
}

export function ParentShell({ activeTab, children }: ParentShellProps) {
  const navigate = useNavigate();

  const tabs: TabItem[] = [
    {
      id: 'home',
      label: 'Home',
      activeIconSrc: '/assets/parent/tab-home-active.svg',
      idleIconSrc: '/assets/parent/tab-home-idle.svg',
      onSelect: () => navigate('/parent/home'),
    },
    {
      id: 'diaper',
      label: 'Diaper',
      activeIconSrc: '/assets/parent/tab-diaper-active.svg',
      idleIconSrc: '/assets/parent/tab-diaper-idle.svg',
      onSelect: () => navigate('/parent/diaper'),
    },
    {
      id: 'updates',
      label: 'Updates',
      activeIconSrc: '/assets/parent/tab-updates-active.svg',
      idleIconSrc: '/assets/parent/tab-updates-idle.svg',
      onSelect: () => navigate('/parent/updates'),
    },
    {
      id: 'journal',
      label: 'Journal',
      activeIconSrc: '/assets/parent/tab-journal-active.svg',
      idleIconSrc: '/assets/parent/tab-journal-idle.svg',
      onSelect: () => navigate('/parent/journal'),
    },
    {
      id: 'profile',
      label: 'Profile',
      activeIconSrc: '/assets/parent/tab-profile-active.svg',
      idleIconSrc: '/assets/parent/tab-profile-idle.svg',
      onSelect: () => navigate('/parent/profile'),
    },
  ];

  return (
    <div className="parent-theme parent-screen">
      <motion.main
        className="parent-body"
        initial={{ y: 12, opacity: 0.96 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.36, ease: 'easeOut' }}
      >
        {children}
      </motion.main>

      <TabBar
        items={tabs}
        activeId={activeTab}
        variant="parent"
        ariaLabel="Parent app navigation"
      />
    </div>
  );
}

