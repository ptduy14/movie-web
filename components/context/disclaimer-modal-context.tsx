'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import {
  DISCLAIMER_COOKIE_MAX_AGE,
  DISCLAIMER_COOKIE_NAME,
} from '../disclaimer/disclaimer-constants';

interface DisclaimerModalContextValueType {
  isDisclaimerOpen: boolean;
  acceptDisclaimer: () => void;
}

const DisclaimerModalContext = createContext<DisclaimerModalContextValueType | undefined>(
  undefined
);

const DISCLAIMER_ENABLED = process.env.NEXT_PUBLIC_DISCLAIMER_MODAL_ENABLED === 'true';

function hasAcceptedCookie(): boolean {
  return document.cookie.split('; ').some((pair) => pair === `${DISCLAIMER_COOKIE_NAME}=1`);
}

export default function DisclaimerModalProvider({ children }: { children: React.ReactNode }) {
  // Closed in the server HTML so pages stay cacheable; the cookie is read after
  // mount, while the brand intro still covers the screen.
  const [isDisclaimerOpen, setIsDisclaimerOpen] = useState<boolean>(false);

  useEffect(() => {
    if (DISCLAIMER_ENABLED && !hasAcceptedCookie()) setIsDisclaimerOpen(true);
  }, []);

  const acceptDisclaimer = () => {
    if (typeof document !== 'undefined') {
      const secure = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${DISCLAIMER_COOKIE_NAME}=1; path=/; max-age=${DISCLAIMER_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
    }
    setIsDisclaimerOpen(false);
  };

  return (
    <DisclaimerModalContext.Provider value={{ isDisclaimerOpen, acceptDisclaimer }}>
      {children}
    </DisclaimerModalContext.Provider>
  );
}

export const useDisclaimerModal = (): DisclaimerModalContextValueType => {
  const context = useContext(DisclaimerModalContext);
  if (!context) {
    throw new Error('useDisclaimerModal must be used within a DisclaimerModalProvider');
  }
  return context;
};
