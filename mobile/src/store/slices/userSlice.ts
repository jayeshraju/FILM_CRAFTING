import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UserState {
  profile: any | null;
  recommendations: any[];
  searchResults: any[];
  following: string[];
}

const initialState: UserState = {
  profile: null,
  recommendations: [],
  searchResults: [],
  following: [],
};

export const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setProfile: (state, action: PayloadAction<any>) => {
      state.profile = action.payload;
    },
    setRecommendations: (state, action: PayloadAction<any[]>) => {
      state.recommendations = action.payload;
    },
    setSearchResults: (state, action: PayloadAction<any[]>) => {
      state.searchResults = action.payload;
    },
    addFollowing: (state, action: PayloadAction<string>) => {
      state.following.push(action.payload);
    },
    removeFollowing: (state, action: PayloadAction<string>) => {
      state.following = state.following.filter(id => id !== action.payload);
    },
  },
});

export const { setProfile, setRecommendations, setSearchResults, addFollowing, removeFollowing } =
  userSlice.actions;
export default userSlice.reducer;
