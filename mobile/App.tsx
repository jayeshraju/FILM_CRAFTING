import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { Provider, useSelector } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from './src/store';
import { RootNavigator } from './src/navigation/RootNavigator';
import { RootState } from './src/store';

const AppContent = () => {
  const isLoggedIn = useSelector((state: RootState) => state.auth.isLoggedIn);

  useEffect(() => {
    const checkToken = async () => {
      // This would be called on app startup to restore session
      const token = await AsyncStorage.getItem('token');
    };

    checkToken();
  }, []);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      <RootNavigator isLoggedIn={isLoggedIn} />
    </>
  );
};

const App = () => {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
};

export default App as any;
