declare module 'redux-persist/integration/react' {
  import { ReactNode } from 'react';
  interface PersistGateProps {
    persistor: any;
    children?: ReactNode;
    loading?: ReactNode;
    onBeforeLift?: () => void;
  }
  export class PersistGate extends React.Component<PersistGateProps, any> {}
}
