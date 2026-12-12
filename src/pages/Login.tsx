import { useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Video } from 'lucide-react';
import { Logo, Spinner, ErrorNotice } from '../components/ui';
import { useAuth } from '../lib/auth';
import { errorMessage } from '../lib/api';
import { loginReturn } from '../lib/scheduling';
export default function Login() {
    const { user, login, register } = useAuth();
    const [search] = useSearchParams();
    const destination = loginReturn(search.get('returnTo'));
    const [mode, setMode] = useState<'login' | 'register'>('login');
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    if (user)
        return <Navigate to={destination} replace/>;
    async function submit(e: FormEvent) {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
            if (mode === 'register')
                await register(username.trim(), email.trim().toLowerCase(), password);
            else
                await login(email.trim().toLowerCase(), password);
        }
        catch (e) {
            setError(errorMessage(e));
        }
        finally {
            setBusy(false);
        }
    }
    function switchMode() {
        setMode(mode === 'login' ? 'register' : 'login');
        setError('');
    }
    return <main className="login-layout">
        <div className="login-story">
            <Logo light/>
            <div>
                <span className="eyebrow">A SPACE TO COME TOGETHER</span>
                <h1>Good to see you.<br />Even from here.</h1>
                <p>A familiar face. A fresh perspective.<br />A whole world of possibilities.</p>
                <div className="login-art">
                    <Video size={72}/>
                    <span className="orbit one"/>
                    <span className="orbit two"/>
                </div>
            </div>
            <small>JOIN MEETING · BY DEVTZ</small>
        </div>
        <div className="login-form-area">
            <Link to="/" className="text-link back-link"><ArrowLeft size={16}/> Back to home</Link>
            <div className="login-card">
                <span className="feature-icon">
                    <Video />
                </span>
                <h2>{mode === 'register' ? 'Create your account.' : 'Your next conversation awaits.'}</h2>
                <p>{mode === 'register' ? 'Choose a username, add your email and a password. No third-party sign-in required.' : 'Welcome back to Join Meeting. Sign in to create a room and bring your people together.'}</p>
                <form className="login-form" onSubmit={submit} noValidate>
                    {mode === 'register' && <div className="login-field">
                        <label htmlFor="username">Username</label>
                        <input id="username" name="username" autoComplete="username" minLength={3} maxLength={50} pattern="[A-Za-z0-9._\-]+" value={username} onChange={e => setUsername(e.target.value)} placeholder="e.g. amina.dev" required/>
                    </div>}
                    <div className="login-field">
                        <label htmlFor="email">Email</label>
                        <input id="email" name="email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required/>
                    </div>
                    <div className="login-field">
                        <label htmlFor="password">Password</label>
                        <input id="password" name="password" type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={mode === 'register' ? 8 : undefined} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'} required/>
                    </div>
                    {error && <ErrorNotice>
                        {error}
                    </ErrorNotice>}
                    <button className="button login-submit" type="submit" disabled={busy}>
                        {busy ? <Spinner /> : null}
                        {busy ? (mode === 'register' ? 'Creating account…' : 'Signing in…') : (mode === 'register' ? 'Create account' : 'Sign in')}
                    </button>
                </form>
                <button className="text-link login-switch" type="button" onClick={switchMode}>
                    {mode === 'register' ? 'Already have an account? Sign in' : 'New here? Create an account'}
                </button>
                <small>By continuing, you agree to our <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy Policy</Link>.</small>
                <div className="login-security">
                    <ShieldCheck size={17}/>
                    <span>Secure sign-in. Your password is hashed and never shared.</span>
                </div>
                <p className="guest-hint">Joining someone else? <Link to="/#join">Use their meeting link</Link>. No account required.</p>
            </div>
        </div>
    </main>;
}
