import toast, { Toaster } from 'react-hot-toast';

export { Toaster };

export const showSuccess = (message: string) => {
  toast.success(message, {
    duration: 3000,
    style: {
      background: '#34C759',
      color: '#fff',
      borderRadius: '12px',
      padding: '12px 16px',
    },
    iconTheme: {
      primary: '#fff',
      secondary: '#34C759',
    },
  });
};

export const showError = (message: string) => {
  toast.error(message, {
    duration: 4000,
    style: {
      background: '#FF3B30',
      color: '#fff',
      borderRadius: '12px',
      padding: '12px 16px',
    },
    iconTheme: {
      primary: '#fff',
      secondary: '#FF3B30',
    },
  });
};

export const showWarning = (message: string) => {
  toast(message, {
    duration: 3500,
    icon: '⚠️',
    style: {
      background: '#FF9500',
      color: '#fff',
      borderRadius: '12px',
      padding: '12px 16px',
    },
  });
};

export const showInfo = (message: string) => {
  toast(message, {
    duration: 3000,
    icon: 'ℹ️',
    style: {
      background: '#007AFF',
      color: '#fff',
      borderRadius: '12px',
      padding: '12px 16px',
    },
  });
};
