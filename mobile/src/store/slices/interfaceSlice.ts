import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface InterfaceState {
  theme: 'dark' | 'light';
  notifications: any[];
  unreadCount: number;
}

const initialState: InterfaceState = {
  theme: 'dark',
  notifications: [],
  unreadCount: 0,
};

export const interfaceSlice = createSlice({
  name: 'interface',
  initialState,
  reducers: {
    setTheme: (state, action: PayloadAction<'dark' | 'light'>) => {
      state.theme = action.payload;
    },
    setNotifications: (state, action: PayloadAction<any[]>) => {
      state.notifications = action.payload;
    },
    addNotification: (state, action: PayloadAction<any>) => {
      state.notifications.unshift(action.payload);
      state.unreadCount += 1;
    },
    setUnreadCount: (state, action: PayloadAction<number>) => {
      state.unreadCount = action.payload;
    },
  },
});

export const { setTheme, setNotifications, addNotification, setUnreadCount } =
  interfaceSlice.actions;
export default interfaceSlice.reducer;
