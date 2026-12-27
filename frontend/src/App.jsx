import { ToastContainer } from './components/common/ToastContainer';
import { useToast } from './hooks/useToast';
import { AppRoutes } from './routes/AppRoutes';

export default function App() {
  const { toasts, addToast, removeToast } = useToast();

  return (
    <>
      <AppRoutes toast={addToast} />
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </>
  );
}
