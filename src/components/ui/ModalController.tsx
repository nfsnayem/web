'use client';

import { useEffect, useState } from 'react';
import QuoteModals, { type ActiveModalType } from './QuoteModals';

const VALID_MODAL_NAMES: ActiveModalType[] = [
  'help',
  'login',
  'terms',
  'privacy',
  'refunds',
  'security',
];

export default function ModalController() {
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);

  useEffect(() => {
    const handleOpenModal = (event: Event) => {
      const modalName = (event as CustomEvent<ActiveModalType>).detail;
      if (modalName && VALID_MODAL_NAMES.includes(modalName)) {
        setActiveModal(modalName);
      }
    };

    window.addEventListener('open-modal', handleOpenModal);
    return () => window.removeEventListener('open-modal', handleOpenModal);
  }, []);

  return (
    <QuoteModals
      activeModal={activeModal}
      onClose={() => setActiveModal(null)}
      onLoginSuccess={() => {}}
    />
  );
}
