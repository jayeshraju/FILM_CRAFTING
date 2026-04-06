import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface PostState {
  posts: any[];
  loading: boolean;
  error: string | null;
}

const initialState: PostState = {
  posts: [],
  loading: false,
  error: null,
};

export const postSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {
    setPosts: (state, action: PayloadAction<any[]>) => {
      state.posts = action.payload;
    },
    addPost: (state, action: PayloadAction<any>) => {
      state.posts.unshift(action.payload);
    },
    updatePost: (state, action: PayloadAction<any>) => {
      const index = state.posts.findIndex(p => p._id === action.payload._id);
      if (index > -1) {
        state.posts[index] = action.payload;
      }
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

export const { setPosts, addPost, updatePost, setLoading, setError } = postSlice.actions;
export default postSlice.reducer;
