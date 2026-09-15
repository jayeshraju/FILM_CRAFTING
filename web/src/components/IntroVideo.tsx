import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface IntroVideoProps {
    onComplete: () => void
}

export default function IntroVideo({ onComplete }: IntroVideoProps) {
    const videoRef = useRef<HTMLVideoElement>(null)
    const [isReady, setIsReady] = useState(false)
    const [videoError, setVideoError] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        console.log('🎬 IntroVideo component mounted')
        console.log('Video source path:', '/assets/intro.mp4')
        
        const video = videoRef.current
        if (video) {
            // Reset video to start
            video.currentTime = 0
            console.log('✓ Video element created and reset to 0')
            console.log('  - readyState:', video.readyState, '(0=not started, 4=loaded enough)')
            console.log('  - networkState:', video.networkState, '(0=empty, 3=loading)')
            
            // Add event listeners for debugging
            const onLoadStart = () => console.log('📥 Video: loading started')
            const onLoadedMetadata = () => {
                console.log('📊 Video: metadata loaded')
                console.log('  - Duration:', video.duration, 'seconds')
            }
            const onCanPlay = () => console.log('▶️ Video: can play')
            const onPlay = () => console.log('▶️ Video: playing')
            const onEnded = () => console.log('⏹️ Video: ended')
            const onError = (e: any) => console.error('❌ Video error:', e)
            
            video.addEventListener('loadstart', onLoadStart)
            video.addEventListener('loadedmetadata', onLoadedMetadata)
            video.addEventListener('canplay', onCanPlay)
            video.addEventListener('play', onPlay)
            video.addEventListener('ended', onEnded)
            video.addEventListener('error', onError)
            
            // Try to play immediately
            console.log('Attempting to play video...')
            const playPromise = video.play()
            if (playPromise !== undefined) {
                playPromise
                    .then(() => {
                        console.log('✅ Video playing successfully')
                        setIsLoading(false)
                    })
                    .catch((error: any) => {
                        console.warn('⚠️ Video autoplay blocked:', error.name, '-', error.message)
                        setIsLoading(false)
                        setVideoError('Click anywhere to play')
                    })
            }
            
            // Cleanup
            return () => {
                video.removeEventListener('loadstart', onLoadStart)
                video.removeEventListener('loadedmetadata', onLoadedMetadata)
                video.removeEventListener('canplay', onCanPlay)
                video.removeEventListener('play', onPlay)
                video.removeEventListener('ended', onEnded)
                video.removeEventListener('error', onError)
            }
        }
    }, [])

    const handleVideoEnd = () => {
        console.log('✓ Video ended, completing intro')
        onComplete()
    }

    const handleVideoError = (e: any) => {
        const video = videoRef.current
        const error = video?.error
        let errorMsg = 'Video error'
        
        if (error) {
            switch(error.code) {
                case 1: errorMsg = 'Video file not found (MEDIA_ERR_ABORTED)'; break
                case 2: errorMsg = 'Network error loading video (MEDIA_ERR_NETWORK)'; break
                case 3: errorMsg = 'Video decoding failed (MEDIA_ERR_DECODE)'; break
                case 4: errorMsg = 'Video format not supported (MEDIA_ERR_SRC_NOT_SUPPORTED)'; break
                default: errorMsg = `Unknown video error: ${error.code}`
            }
        }
        
        console.error('❌ Video error:', errorMsg, error?.message)
        setIsLoading(false)
        setVideoError(errorMsg)
        // Auto-skip after 3 seconds
        setTimeout(onComplete, 3000)
    }

    const handleCanPlay = () => {
        console.log('✅ Video can play now')
        setIsReady(true)
        setIsLoading(false)
    }

    const handleLoadedMetadata = () => {
        console.log('📊 Video metadata loaded')
    }

    const handlePlay = () => {
        console.log('▶️ Video started playing')
    }

    const handleClick = () => {
        const video = videoRef.current
        if (video) {
            if (video.paused) {
                console.log('Attempting to play video on click')
                video.play().catch(err => console.error('Failed to play:', err))
            } else {
                console.log('Skipping intro')
                onComplete()
            }
        }
    }

    // Add keyboard support for skipping
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                console.log('ESC pressed - skipping intro')
                onComplete()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [])

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                onClick={handleClick}
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: '#000',
                    zIndex: 9999,
                    overflow: 'hidden',
                    cursor: videoError || !isReady ? 'pointer' : 'default',
                }}
            >
                <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    onEnded={handleVideoEnd}
                    onError={handleVideoError}
                    onCanPlay={handleCanPlay}
                    onLoadedMetadata={handleLoadedMetadata}
                    onPlay={handlePlay}
                    onLoadStart={() => console.log('📥 Video: load starting')}
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        backgroundColor: '#000',
                        display: 'block',
                    }}
                >
                    <source src="/assets/intro.mp4" type="video/mp4" />
                    Your browser does not support the video tag.
                </video>

                {/* Loading indicator */}
                {isLoading && !videoError && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            textAlign: 'center',
                        }}
                    >
                        <div
                            style={{
                                width: 50,
                                height: 50,
                                border: '3px solid rgba(255,255,255,0.3)',
                                borderTop: '3px solid #fff',
                                borderRadius: '50%',
                                animation: 'spin 1s linear infinite',
                                margin: '0 auto 20px',
                            }}
                        />
                        <div style={{ color: '#fff', fontSize: 14 }}>Loading intro video...</div>
                    </motion.div>
                )}

                {/* Error message */}
                {videoError && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            color: '#fff',
                            textAlign: 'center',
                            fontSize: 18,
                        }}
                    >
                        <div>{videoError}</div>
                        <div style={{ fontSize: 14, marginTop: 10, opacity: 0.7 }}>or press ESC to skip</div>
                    </motion.div>
                )}

                {/* Skip button - appears after a delay */}
                <motion.button
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isReady ? 1 : 0 }}
                    transition={{ delay: 2 }}
                    onClick={(e) => {
                        e.stopPropagation()
                        onComplete()
                    }}
                    style={{
                        position: 'absolute',
                        bottom: 40,
                        right: 40,
                        backgroundColor: 'rgba(255, 255, 255, 0.2)',
                        border: '1px solid rgba(255, 255, 255, 0.3)',
                        borderRadius: 8,
                        padding: '10px 20px',
                        color: '#fff',
                        fontSize: 14,
                        cursor: 'pointer',
                        backdropFilter: 'blur(10px)',
                        transition: 'background-color 0.2s',
                        zIndex: 10000,
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.3)'
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)'
                    }}
                >
                    Skip Intro →
                </motion.button>

                <style>{`
                    @keyframes spin {
                        to { transform: rotate(360deg); }
                    }
                `}</style>
            </motion.div>
        </AnimatePresence>
    )
}