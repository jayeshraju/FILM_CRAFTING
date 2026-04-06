import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'

const ROLES = [
    { id: 'director', label: '🎬 Director' },
    { id: 'producer', label: '🎥 Producer' },
    { id: 'cinematographer', label: '📷 Cinematographer' },
    { id: 'editor', label: '✂️ Editor' },
    { id: 'screenwriter', label: '📝 Screenwriter' },
    { id: 'actor', label: '🎭 Actor' },
    { id: 'sound_designer', label: '🎧 Sound Designer' },
    { id: 'colorist', label: '🎨 Colorist' },
    { id: 'vfx_artist', label: '✨ VFX Artist' },
]

type Step = 'credentials' | 'roles'

export default function AuthPage() {
    const [mode, setMode] = useState<'login' | 'register'>('login')
    const [step, setStep] = useState<Step>('credentials')
    const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '' })
    const [selectedRoles, setSelectedRoles] = useState<string[]>([])
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const { login, register } = useAuth()

    const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

    const toggleRole = (role: string) => {
        setSelectedRoles(prev =>
            prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
        )
    }

    const handleCredentialsSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')

        if (mode === 'login') {
            setLoading(true)
            try {
                await login(form.email, form.password)
            } catch (err: any) {
                const msg = err?.response?.data?.error || err?.response?.data?.message || err.message || 'Invalid credentials'
                setError(msg)
            } finally {
                setLoading(false)
            }
        } else {
            if (!form.firstName.trim() || !form.lastName.trim()) {
                setError('First and last name are required')
                return
            }
            // Go to role selection
            setStep('roles')
            setError('')
        }
    }

    const handleRegister = async () => {
        if (selectedRoles.length === 0) {
            setError('Please select at least one role')
            return
        }
        setError('')
        setLoading(true)
        try {
            await register({ ...form, roles: selectedRoles })
        } catch (err: any) {
            const msg = err?.response?.data?.error || err?.response?.data?.message || err.message || 'Something went wrong'
            setError(msg)
            setStep('credentials')
        } finally {
            setLoading(false)
        }
    }

    const switchMode = (newMode: 'login' | 'register') => {
        setMode(newMode)
        setStep('credentials')
        setError('')
        setSelectedRoles([])
    }

    return (
        <div className="auth-page">
            <div className="auth-card" style={{ maxWidth: step === 'roles' ? 520 : 420 }}>
                <div className="auth-logo">🎬 FilmCraft</div>
                <p className="auth-subtitle">
                    {mode === 'login'
                        ? 'Welcome back, filmmaker'
                        : step === 'credentials'
                            ? 'Join the filmmaker network'
                            : 'What do you do?'}
                </p>

                {error && <div className="error-msg" style={{ marginBottom: 16 }}>{error}</div>}

                {/* ---- ROLE SELECTION STEP ---- */}
                {step === 'roles' && (
                    <div>
                        <p className="text-sm text-muted" style={{ marginBottom: 16 }}>
                            Select all that apply — you can update this later.
                        </p>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 24 }}>
                            {ROLES.map(role => {
                                const selected = selectedRoles.includes(role.id)
                                return (
                                    <button
                                        key={role.id}
                                        type="button"
                                        onClick={() => toggleRole(role.id)}
                                        style={{
                                            padding: '10px 8px',
                                            borderRadius: 'var(--radius-md)',
                                            border: selected
                                                ? '1.5px solid var(--accent-primary)'
                                                : '1.5px solid var(--border)',
                                            background: selected ? 'var(--accent-glow)' : 'var(--bg-secondary)',
                                            color: selected ? 'var(--accent-secondary)' : 'var(--text-secondary)',
                                            fontSize: 13,
                                            fontWeight: selected ? 600 : 400,
                                            cursor: 'pointer',
                                            transition: 'var(--transition)',
                                            textAlign: 'center',
                                        }}
                                    >
                                        {role.label}
                                    </button>
                                )
                            })}
                        </div>
                        <button
                            className="btn btn-primary"
                            style={{ width: '100%', padding: 13, fontSize: 15 }}
                            onClick={handleRegister}
                            disabled={loading}
                        >
                            {loading ? (
                                <><div className="spinner" style={{ borderTopColor: '#fff', width: 16, height: 16 }} /> Creating account…</>
                            ) : 'Create Account →'}
                        </button>
                        <button
                            className="btn btn-ghost"
                            style={{ width: '100%', marginTop: 8 }}
                            onClick={() => setStep('credentials')}
                        >
                            ← Back
                        </button>
                    </div>
                )}

                {/* ---- CREDENTIALS STEP ---- */}
                {step === 'credentials' && (
                    <>
                        <form className="auth-form" onSubmit={handleCredentialsSubmit}>
                            {mode === 'register' && (
                                <div className="form-row">
                                    <div className="input-group">
                                        <label>First Name</label>
                                        <input
                                            type="text" placeholder="Jane" value={form.firstName}
                                            onChange={e => set('firstName', e.target.value)} required
                                        />
                                    </div>
                                    <div className="input-group">
                                        <label>Last Name</label>
                                        <input
                                            type="text" placeholder="Doe" value={form.lastName}
                                            onChange={e => set('lastName', e.target.value)} required
                                        />
                                    </div>
                                </div>
                            )}
                            <div className="input-group">
                                <label>Email</label>
                                <input
                                    type="email" placeholder="you@example.com" value={form.email}
                                    onChange={e => set('email', e.target.value)} required
                                />
                            </div>
                            <div className="input-group">
                                <label>Password</label>
                                <input
                                    type="password" placeholder="••••••••" value={form.password}
                                    onChange={e => set('password', e.target.value)} required
                                    minLength={6}
                                />
                            </div>
                            <button type="submit" className="btn btn-primary" disabled={loading}>
                                {loading ? (
                                    <><div className="spinner" style={{ borderTopColor: '#fff', width: 16, height: 16 }} /> Signing in…</>
                                ) : mode === 'login' ? 'Sign In' : 'Next: Select Roles →'}
                            </button>
                        </form>

                        <div className="auth-switch">
                            {mode === 'login' ? (
                                <>Don't have an account?
                                    <button onClick={() => switchMode('register')}>Sign up</button>
                                </>
                            ) : (
                                <>Already have an account?
                                    <button onClick={() => switchMode('login')}>Sign in</button>
                                </>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}
