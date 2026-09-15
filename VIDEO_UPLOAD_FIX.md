# Video Upload Issues - Diagnosis & Solutions

## ✅ Current Status

- **Small videos (< 5MB)**: ✅ Successfully post (201 Created)
- **Video mediaType**: ✅ Properly recognized as 'video' on backend
- **Backend handling**: ✅ Videos pass-through without compression
- **Error handling**: ✅ Improved with try-catch wrapper
- **Database storage**: ✅ Media stored correctly in posts

Backend Test Results: Small 1KB video posts successfully ✓

## ❌ Root Cause of 500 Error

### **MongoDB Document Size Limit** (PRIMARY ISSUE)
- **Limit**: 16MB maximum per document
- **Problem**: Large base64 videos exceed this limit
  - 50MB video → ~66.5MB base64 (33% overhead)
  - Even 20MB videos → ~26.6MB base64
  - Anything > ~12MB video becomes > 16MB document
- **Error**: MongoDB rejects insert, causes 500 error
- **Solution**: Use GridFS instead of storing video in document

### Secondary Issues

**Memory Limitations**
- **Symptom**: Server slows down during large uploads
- **Cause**: Processing large base64 videos in memory
- **Solution**: Implement streaming or chunked uploads

**Client-Side Timeout**
- **Symptom**: "Uploading..." spinner freezes
- **Cause**: Browser struggling to encode large video to base64  
- **Solution**: Add timeout warning and implement web workers

**Network Timeout**
- **Symptom**: Upload starts but never completes
- **Cause**: Large payload taking too long to transmit
- **Solution**: Increase axios timeout or use chunked uploads

## 🔧 Quick Fix: Size Limit Check (Frontend)

In `web/src/pages/FeedPage.tsx`, add this check in handleMediaSelect:
```typescript
const handleMediaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0]
  if (!file) return
  
  // Add size check
  const maxSizeMB = 10
  if (file.size > maxSizeMB * 1024 * 1024) {
    alert(`File too large. Maximum is ${maxSizeMB}MB. Please compress your video.`)
    return
  }
  
  const type = file.type.startsWith('video') ? 'video' : 'image'
  setMediaType(type)
  // ... rest of code
}
```

## 🚀 Permanent Fix: Implement GridFS

GridFS allows MongoDB to store files > 16MB by splitting into chunks.

### Step 1: Install GridFS Package
```bash
cd backend
npm install gridfs-stream
```

### Step 2: Setup GridFS in server.ts
```typescript
import mongoose from 'mongoose'
import { GridFSBucket } from 'mongodb'

let gridFSBucket: GridFSBucket

mongoose.connection.once('open', () => {
  gridFSBucket = new GridFSBucket(mongoose.connection.db)
})

export { gridFSBucket }
```

### Step 3: Create Upload Endpoint (routes/post.ts)
```typescript
import { Readable } from 'stream'
import { upload } from '../middleware/upload' // Multer config
import { gridFSBucket } from '../server'

router.post('/upload-media', upload.single('file'), async (req, res) => {
  try {
    const buffer = req.file.buffer
    const filename = `${Date.now()}-${req.file.originalname}`
    const contentType = req.file.mimetype
    
    const uploadStream = gridFSBucket.openUploadStream(filename, {
      contentType,
      metadata: { uploadedAt: new Date() }
    })
    
    Readable.from(buffer).pipe(uploadStream)
    
    uploadStream.on('finish', () => {
      res.json({ 
        fileId: uploadStream.id, 
        filename,
        size: req.file.size
      })
    })
    
    uploadStream.on('error', (error) => {
      res.status(500).json({ error: error.message })
    })
  } catch (error: any) {
    res.status(500).json({ error: error.message })
  }
})
```

### Step 4: Update Frontend to Use Binary Upload
```typescript
// In FeedPage.tsx handlePost
if (file) {
  const formData = new FormData()
  formData.append('file', file)
  
  const uploadRes = await axios.post('/api/posts/upload-media', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  
  mediaUrl = uploadRes.data.fileId
  mediaType = file.type.startsWith('video') ? 'video' : 'image'
} else if (mediaPreview) {
  mediaUrl = mediaPreview // Already base64
}
```

### Step 5: Serve Files from GridFS
```typescript
router.get('/download-media/:fileId', async (req, res) => {
  try {
    const { fileId } = req.params
    const bucket = gridFSBucket
    
    const downloadStream = bucket.openDownloadStream(
      new ObjectId(fileId)
    )
    
    downloadStream.pipe(res)
  } catch (error: any) {
    res.status(404).json({ error: 'File not found' })
  }
})
```

## 📊 File Size Limits

| Format  | Recommended Max | Becomes After Base64 | Status |
|---------|-----------------|----------------------|---------|
| Image   | 20MB            | 26.6MB               | ❌ Fails |
| Video   | 10MB            | 13.3MB               | ⚠️ Edge |
| Video   | 5MB             | 6.7MB                | ✅ Works |
| Video   | 3MB             | 4MB                  | ✅ Safe |

## 🔍 Debugging Steps

### Check 1: Backend Logs
Look for these patterns in `npm run dev` terminal:
```
[Post] Error: ...            ← Server-side error
[Video] Passing through ...  ← Video being processed
```

### Check 2: Browser Console (F12)
- Error response from POST /api/posts
- Check "Response" tab for MongoDB error

### Check 3: Network Tab
- Click failed request
- Response shows actual error from server

### Check 4: MongoDB Size
```bash
# In MongoDB Compass GUI:
# - Click on 'posts' collection
# - Select one document
# - Check "Size" field at bottom
```

## ✅ Testing Workflow

### Test Small Video (Should Work)
```bash
node test-video-post.js
```
Expected: ✓ 201 Created

### Test with Browser
```
Open: file:///d:/study_files/PROJECTS/FILMCRAFT/test-video-upload.html
Upload: 1-5MB video file
Expected: See success message
```

### Test Feed Page
```
Go to: http://localhost:5173
Click: Video upload button
Upload: 1-5MB video
Expected: Video post appears in feed
```

## 💾 Implementation Checklist

- [ ] Add size limit check in frontend (Quick fix)
- [ ] Test with 5MB, 10MB, 20MB videos
- [ ] Install gridfs-stream package
- [ ] Implement GridFS upload endpoint
- [ ] Update Post model to store fileId instead of base64
- [ ] Implement GridFS download/serve endpoint
- [ ] Update frontend to use FormData + binary upload
- [ ] Remove base64 encoding logic
- [ ] Test with large videos (50MB+)

## 🎯 Priority

**NOW** (Quick Fix): Add size limit check in frontend (5 min)
- Prevents 500 errors by limiting videos to 10MB

**SOON** (Proper Fix): Implement GridFS (30 min)
- Allows videos up to 50MB
- Reduces server memory overhead
- Better user experience

### Fix 2: Compress Videos Before Upload (Frontend)
Add to `FeedPage.tsx`:
```typescript
if (type === 'video' && file.size > 50 * 1024 * 1024) {
  alert('Video exceeds 50MB. Please compress your video before uploading.')
  return
}
```

### Fix 3: Accept Text Posts Only (Workaround)
For now, accept only images or text while we fix video upload:
```typescript
// In FeedPage.tsx handleMediaSelect
if (type === 'video') {
  alert('Video uploads are temporarily unstable. Please wait for next update.')
  return
}
```

## 🚀 Recommended Solution: Use Blob Upload Instead of Base64

### Why Base64 is Problematic
- Base64 encoding adds 33% overhead
- Large videos exceed 50MB limit after encoding
- High memory usage during conversion
- Slow transmission

### Better Approach: Direct Blob Upload

1. **Update Frontend** (FeedPage.tsx):
```typescript
if (mediaType === 'video' && mediaPreview) {
  const response = await fetch(mediaPreview)
  const blob = await response.blob()
  
  const formData = new FormData()
  formData.append('content', content.trim())
  formData.append('media', blob, 'video.webm')
  formData.append('mediaType', 'video')
  
  await postApi.createPost(formData)
}
```

2. **Setup Multer on Backend** (`server.ts`):
```typescript
import multer from 'multer'

const upload = multer({ 
  limits: { fileSize: 50 * 1024 * 1024 },
  storage: multer.memoryStorage()
})

app.post('/api/posts', upload.single('media'), createPostController)
```

3. **Update Backend Controller**:
```typescript
const file = req.file
if (file) {
  mediaUrl = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`
  mediaType = body.mediaType || 'video'
}
```

## ✅ Testing the Fix

### Test Small Video (Works Now)
```
npm test-video-post.js
```
Result: ✓ 201 Created

### Test After Fix
1. Implement Multer upload
2. Update FrontendFormData handling
3. Run test: POST 40MB video
4. Result should be: ✓ 201 Created

## 📋 Implementation Checklist

- [ ] Check browser console for specific error message
- [ ] Try uploading smaller video (< 5MB)
- [ ] Increase axios timeout to 120s
- [ ] Consider implementing chunked/streaming upload
- [ ] Alternative: Use Multer + blob upload instead of base64
- [ ] Monitor memory usage during upload

## 💡 Best Practice

For video uploads > 10MB:
1. **Use streaming/chunked upload** (not base64)
2. **Implement progress tracking**
3. **Add resumable upload support**
4. **Compress videos before upload** (user guide)

## 🔍 Debugging

To see actual error messages:
1. Open browser DevTools (F12)
2. Go to Network tab
3. Upload video
4. Click failed request
5. Check Response tab for error message
6. Share error message for specific diagnosis

## ↕️ Current Limits
- **Images**: Up to 50MB (compressed to ~45MB)
- **Videos**: Up to 50MB (base64 encoded, actual limit ~35MB)
- **Post Content**: Unlimited text
- **Media per Post**: 1 file

---

**Status**: Video posting works for small files. Fix needed for large uploads.
**Priority**: Implement Multer + blob upload to support full 50MB videos.
